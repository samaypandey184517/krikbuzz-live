import { WebSocket, WebSocketServer } from 'ws';
import mongoose from 'mongoose';
import Match from '../models/Match.js';
import Ball from '../models/Ball.js';
import { formatMatchSummary } from '../services/matchService.js';
import createRoomManager from './roomManager.js';

export const DEFAULT_HEARTBEAT_INTERVAL_MS = 30_000;

function sendJson(ws, payload) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
    return true;
  }
  return false;
}

export function buildBallEventMessage({ matchId, ball, match, isReplay = false }) {
  const plainBall = typeof ball.toJSON === 'function' ? ball.toJSON() : ball;
  const summary = match ? formatMatchSummary(match) : null;

  return {
    type: 'ball',
    seq: plainBall.seq,
    matchId,
    isReplay,
    ball: plainBall,
    scoreboard: summary?.score || plainBall.scoreSnapshot || null,
    matchStatus: summary?.status || null,
    matchCycle: summary?.matchCycle || null,
    target: summary?.target ?? null,
    result: summary?.result ?? null,
  };
}

function validateWsQuery(rawUrl) {
  const parsed = new URL(rawUrl || '/ws', 'http://localhost');
  const matchId = String(parsed.searchParams.get('matchId') || '').trim();
  const sinceRaw = parsed.searchParams.get('since');

  if (!matchId || (matchId !== 'demo' && !mongoose.isValidObjectId(matchId))) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      message: 'Valid matchId query parameter is required (e.g. matchId=demo).',
    };
  }

  let since = 0;
  if (sinceRaw !== null && sinceRaw !== '') {
    if (!/^\d+$/.test(sinceRaw.trim())) {
      return {
        ok: false,
        code: 'VALIDATION_ERROR',
        message: 'since query parameter must be a non-negative integer.',
      };
    }
    since = Number(sinceRaw.trim());
  }

  return { ok: true, matchId, since };
}

export function attachWebSocketServer({
  server,
  path = '/ws',
  matchModel = Match,
  ballModel = Ball,
  heartbeatIntervalMs = DEFAULT_HEARTBEAT_INTERVAL_MS,
  logger = console,
} = {}) {
  const wss = new WebSocketServer({ server, path });
  const roomManager = createRoomManager();

  function deliverBallToClient(client, eventPayload, { isReplay = false } = {}) {
    if (client.mode === 'closed' || client.ws.readyState !== WebSocket.OPEN) {
      return false;
    }

    // Strict per-client deduplication & monotonic sequence enforcement.
    if (eventPayload.seq <= client.lastDeliveredSeq) {
      return false;
    }

    const message = {
      ...eventPayload,
      isReplay,
    };

    const sent = sendJson(client.ws, message);
    if (sent) {
      client.lastDeliveredSeq = eventPayload.seq;
    }
    return sent;
  }

  function broadcastBall({ matchId, ball, match }) {
    const eventPayload = buildBallEventMessage({
      matchId,
      ball,
      match,
      isReplay: false,
    });

    const clients = roomManager.getClients(matchId);
    for (const client of clients) {
      if (client.mode === 'closed') continue;

      if (client.mode === 'replaying') {
        // Buffer live events while MongoDB replay is in flight so zero events are lost.
        client.buffer.push(eventPayload);
      } else {
        deliverBallToClient(client, eventPayload, { isReplay: false });
      }
    }
  }

  function broadcastMatchEvent(matchId, payload) {
    const clients = roomManager.getClients(matchId);
    for (const client of clients) {
      if (client.mode === 'live' && client.ws.readyState === WebSocket.OPEN) {
        sendJson(client.ws, { matchId, ...payload });
      }
    }
  }

  async function findMatch(matchId) {
    if (matchId === 'demo') {
      return matchModel.findOne({ slug: 'demo' });
    }
    return matchModel.findById(matchId);
  }

  async function fetchMissedBalls(resolvedMatchId, since) {
    const query = ballModel.find({
      matchId: resolvedMatchId,
      seq: { $gt: since },
    });

    if (typeof query?.sort === 'function') {
      return query.sort({ seq: 1 });
    }
    const list = await query;
    return Array.isArray(list) ? [...list].sort((a, b) => a.seq - b.seq) : [];
  }

  function cleanupClient(client) {
    if (client.mode === 'closed') return;
    client.mode = 'closed';
    client.buffer.length = 0;
    if (client.matchId) {
      roomManager.removeClient(client.matchId, client);
    }
  }

  wss.on('connection', async (ws, req) => {
    const queryCheck = validateWsQuery(req.url);
    if (!queryCheck.ok) {
      sendJson(ws, {
        type: 'error',
        code: queryCheck.code,
        message: queryCheck.message,
      });
      ws.close(1008, queryCheck.message);
      return;
    }

    const { matchId, since } = queryCheck;

    // 1 & 2. Register client & live-event buffer IMMEDIATELY before any async DB await.
    const client = {
      ws,
      matchId,
      isAlive: true,
      mode: 'replaying',
      lastDeliveredSeq: since,
      buffer: [],
    };

    roomManager.addClient(matchId, client);

    ws.on('pong', () => {
      client.isAlive = true;
    });

    ws.on('close', () => {
      cleanupClient(client);
    });

    ws.on('error', (error) => {
      logger.error('[WS] Client socket error:', error.message);
      cleanupClient(client);
    });

    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(String(raw));
        if (msg?.type === 'ping') {
          sendJson(ws, { type: 'pong' });
        }
      } catch {
        // Ignore malformed optional client frames
      }
    });

    try {
      // 3 & 4. Validate match exists and fetch missed balls from MongoDB (authoritative).
      const matchDoc = await findMatch(matchId);
      if (client.mode === 'closed' || ws.readyState !== WebSocket.OPEN) {
        cleanupClient(client);
        return;
      }

      if (!matchDoc) {
        sendJson(ws, {
          type: 'error',
          code: 'NOT_FOUND',
          message: `Match "${matchId}" not found.`,
        });
        cleanupClient(client);
        ws.close(1008, 'Match not found');
        return;
      }

      const resolvedMatchId = matchDoc.slug || String(matchDoc.id || matchDoc._id);
      const missedBalls = await fetchMissedBalls(resolvedMatchId, since);

      if (client.mode === 'closed' || ws.readyState !== WebSocket.OPEN) {
        cleanupClient(client);
        return;
      }

      // 5 & 6. Send all missed balls strictly ascending.
      const sortedMissed = [...missedBalls].sort((a, b) => a.seq - b.seq);
      for (const ball of sortedMissed) {
        const payload = buildBallEventMessage({
          matchId: resolvedMatchId,
          ball,
          match: matchDoc,
          isReplay: true,
        });
        deliverBallToClient(client, payload, { isReplay: true });
      }

      // 7, 8 & 9. Synchronously drain buffered live events, dedupe, and atomically switch to live.
      client.buffer.sort((a, b) => a.seq - b.seq);
      for (const bufferedEvent of client.buffer) {
        deliverBallToClient(client, bufferedEvent, { isReplay: false });
      }
      client.buffer.length = 0;
      client.mode = 'live';

      const summary = formatMatchSummary(matchDoc);
      sendJson(ws, {
        type: 'replay_complete',
        matchId: resolvedMatchId,
        latestSeq: Math.max(summary.latestSeq || 0, client.lastDeliveredSeq),
        scoreboard: summary.score,
        matchStatus: summary.status,
        matchCycle: summary.matchCycle,
        target: summary.target,
        result: summary.result,
      });
    } catch (error) {
      logger.error('[WS] Replay failed:', error.message);
      if (ws.readyState === WebSocket.OPEN) {
        sendJson(ws, {
          type: 'error',
          code: 'REPLAY_FAILED',
          message: 'Failed to replay missed match events.',
        });
        ws.close(1011, 'Replay failed');
      }
      cleanupClient(client);
    }
  });

  // 10. Server-side ping/pong heartbeat & stale connection termination.
  const heartbeatTimer = setInterval(() => {
    for (const client of roomManager.getAllClients()) {
      if (client.mode === 'closed') continue;

      if (!client.isAlive) {
        cleanupClient(client);
        client.ws.terminate();
        continue;
      }

      client.isAlive = false;
      if (client.ws.readyState === WebSocket.OPEN) {
        client.ws.ping();
      }
    }
  }, heartbeatIntervalMs);

  if (typeof heartbeatTimer.unref === 'function') {
    heartbeatTimer.unref();
  }

  wss.on('close', () => {
    clearInterval(heartbeatTimer);
  });

  function close() {
    clearInterval(heartbeatTimer);
    for (const client of roomManager.getAllClients()) {
      cleanupClient(client);
      try {
        client.ws.terminate();
      } catch {
        // ignore close errors during shutdown
      }
    }
    roomManager.clear();
    return new Promise((resolve) => {
      wss.close(() => resolve());
    });
  }

  return {
    wss,
    roomManager,
    broadcastBall,
    broadcastMatchEvent,
    close,
  };
}

export default attachWebSocketServer;
