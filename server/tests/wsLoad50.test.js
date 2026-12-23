import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import WebSocket from 'ws';
import createSimulatorService from '../src/services/simulatorService.js';
import attachWebSocketServer from '../src/ws/wsServer.js';
import { createInMemoryBallModel, createInMemoryMatchModel } from './helpers/inMemoryStore.js';
import { createDemoMatchSeed } from '../src/services/cricketScoringService.js';

function percentile(sorted, p) {
  if (!sorted.length) return 0;
  const idx = Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1);
  return sorted[idx];
}

function connectClient(url) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(url);
    const state = {
      ws,
      seqs: [],
      duplicates: 0,
      seen: new Set(),
      latenciesMs: [],
      replayedCount: 0,
      replayComplete: false,
      failed: false,
    };

    const timer = setTimeout(() => {
      reject(new Error(`Timeout waiting for initial replay_complete on ${url}`));
    }, 5000);

    ws.on('error', () => {
      state.failed = true;
    });

    ws.on('message', (raw) => {
      const receivedNs = process.hrtime.bigint();
      const msg = JSON.parse(String(raw));

      if (msg.type === 'ball') {
        if (state.seen.has(msg.seq)) {
          state.duplicates += 1;
        } else {
          state.seen.add(msg.seq);
          state.seqs.push(msg.seq);
        }
        if (msg.isReplay) {
          state.replayedCount += 1;
        }
        if (globalThis.__wsLoadSentNs?.has(msg.seq)) {
          const sentNs = globalThis.__wsLoadSentNs.get(msg.seq);
          state.latenciesMs.push(Number(receivedNs - sentNs) / 1e6);
        }
      } else if (msg.type === 'replay_complete') {
        state.replayComplete = true;
        clearTimeout(timer);
        resolve(state);
      }
    });
  });
}

function waitUntil(fn, timeoutMs = 5000) {
  return new Promise((resolve, reject) => {
    const started = Date.now();
    const tick = () => {
      if (fn()) return resolve();
      if (Date.now() - started > timeoutMs) {
        return reject(new Error('Load test wait condition timed out'));
      }
      setTimeout(tick, 15);
    };
    tick();
  });
}

test('WebSocket 50-client simultaneous load test with disconnect/reconnect replay & latency measurement', async () => {
  const TOTAL_CLIENTS = 50;
  const RECONNECT_COUNT = 10;
  const TOTAL_BALLS = 20;

  const matchModel = createInMemoryMatchModel([createDemoMatchSeed()]);
  const ballModel = createInMemoryBallModel();
  const sentTimestampsNs = new Map();
  globalThis.__wsLoadSentNs = sentTimestampsNs;

  const server = http.createServer((_req, res) => {
    res.writeHead(200);
    res.end('ok');
  });

  const wsServer = attachWebSocketServer({
    server,
    matchModel,
    ballModel,
    heartbeatIntervalMs: 30000,
  });

  const simulator = createSimulatorService({
    matchModel,
    ballModel,
    registry: new Map(),
    onBallPersisted: (payload) => {
      sentTimestampsNs.set(payload.ball.seq, process.hrtime.bigint());
      wsServer.broadcastBall(payload);
    },
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();

  let clients = [];
  try {
    // 1. Connect 50 simultaneous clients
    const connectPromises = Array.from({ length: TOTAL_CLIENTS }, () =>
      connectClient(`ws://127.0.0.1:${port}/ws?matchId=demo&since=0`)
    );
    clients = await Promise.all(connectPromises);
    const connectedCount = clients.filter((c) => !c.failed && c.replayComplete).length;
    assert.equal(connectedCount, TOTAL_CLIENTS);

    // 2. Broadcast first 8 balls to all 50 clients
    for (let i = 0; i < 8; i += 1) {
      await simulator.tick({ runsBat: 1, extrasType: 'none', extras: 0, wicket: false });
    }
    await waitUntil(() => clients.every((c) => c.seqs.length === 8));

    // 3. Disconnect 10 clients mid-stream
    const droppedClients = clients.slice(0, RECONNECT_COUNT);
    const steadyClients = clients.slice(RECONNECT_COUNT);
    await Promise.all(
      droppedClients.map(
        (c) =>
          new Promise((resolve) => {
            c.ws.once('close', resolve);
            c.ws.close(1000, 'Simulated network drop');
          })
      )
    );

    // 4. Generate balls 9..15 while those 10 clients are offline
    for (let i = 8; i < 15; i += 1) {
      await simulator.tick({ runsBat: 2, extrasType: 'none', extras: 0, wicket: false });
    }
    await waitUntil(() => steadyClients.every((c) => c.seqs.length === 15));

    // 5. Reconnect the 10 dropped clients with since=8 and verify missed-ball replay
    const reconnected = await Promise.all(
      droppedClients.map(async (oldClient) => {
        const lastSeq = oldClient.seqs[oldClient.seqs.length - 1];
        const nextState = await connectClient(
          `ws://127.0.0.1:${port}/ws?matchId=demo&since=${lastSeq}`
        );
        // Merge pre-drop seqs directly into live nextState so subsequent live events append cleanly
        nextState.seqs.unshift(...oldClient.seqs);
        for (const s of oldClient.seen) nextState.seen.add(s);
        nextState.duplicates += oldClient.duplicates;
        nextState.latenciesMs.unshift(...oldClient.latenciesMs);
        return nextState;
      })
    );
    const allClients = [...reconnected, ...steadyClients];
    clients = allClients;

    // 6. Send final balls 16..20 while re-wired
    for (let i = 15; i < TOTAL_BALLS; i += 1) {
      await simulator.tick({ runsBat: 4, extrasType: 'none', extras: 0, wicket: false });
    }
    await waitUntil(() => allClients.every((c) => c.seqs.length === TOTAL_BALLS));

    // 7. Compute and assert strict invariants across all 50 clients x 20 balls = 1000 deliveries
    let totalReceived = 0;
    let totalMissing = 0;
    let totalDuplicates = 0;
    let connectionFailures = 0;
    const allLatencies = [];

    for (const c of allClients) {
      if (c.failed) connectionFailures += 1;
      totalReceived += c.seqs.length;
      totalDuplicates += c.duplicates;

      for (let seq = 1; seq <= TOTAL_BALLS; seq += 1) {
        if (!c.seen.has(seq)) totalMissing += 1;
      }
      // Strictly ascending check
      for (let idx = 1; idx < c.seqs.length; idx += 1) {
        assert.ok(c.seqs[idx] > c.seqs[idx - 1], 'Sequence order violated');
      }
      allLatencies.push(...c.latenciesMs);
    }

    allLatencies.sort((a, b) => a - b);
    const avgLatency =
      allLatencies.reduce((sum, v) => sum + v, 0) / Math.max(1, allLatencies.length);
    const p95Latency = percentile(allLatencies, 95);
    const maxLatency = allLatencies[allLatencies.length - 1] || 0;

    console.log(
      `[WS Load 50] clients=${connectedCount}/${TOTAL_CLIENTS}, received=${totalReceived}/${
        TOTAL_CLIENTS * TOTAL_BALLS
      }, missing=${totalMissing}, duplicates=${totalDuplicates}, failures=${connectionFailures}, reconnected=${
        reconnected.length
      }/${RECONNECT_COUNT}, latencyAvg=${avgLatency.toFixed(2)}ms, latencyP95=${p95Latency.toFixed(
        2
      )}ms, latencyMax=${maxLatency.toFixed(2)}ms`
    );

    assert.equal(connectionFailures, 0);
    assert.equal(totalReceived, TOTAL_CLIENTS * TOTAL_BALLS);
    assert.equal(totalMissing, 0);
    assert.equal(totalDuplicates, 0);
  } finally {
    delete globalThis.__wsLoadSentNs;
    for (const c of clients) {
      try {
        c.ws.close();
      } catch {
        // ignore
      }
    }
    await wsServer.close();
    await new Promise((resolve) => server.close(resolve));
  }
});
