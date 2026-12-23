import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { WebSocket } from 'ws';
import createApp from '../src/app.js';
import attachWebSocketServer from '../src/ws/wsServer.js';
import createSimulatorService from '../src/services/simulatorService.js';
import { createDemoMatchSeed } from '../src/services/cricketScoringService.js';
import {
  createInMemoryBallModel,
  createInMemoryMatchModel,
  createInMemoryUserModel,
  createObjectId,
} from './helpers/inMemoryStore.js';

async function startWsTestHarness({
  heartbeatIntervalMs = 30_000,
  ballModel = createInMemoryBallModel(),
  matchModel = createInMemoryMatchModel(),
} = {}) {
  const userModel = createInMemoryUserModel();
  const app = createApp({
    userModel,
    matchModel,
    ballModel,
    getJwtSecret: () => 'krikbuzz-ws-test-secret-key-32chars',
    disableRateLimit: true,
  });

  const server = http.createServer(app);
  const wsServer = attachWebSocketServer({
    server,
    matchModel,
    ballModel,
    heartbeatIntervalMs,
    logger: { log() {}, error() {} },
  });

  const simulator = createSimulatorService({
    matchModel,
    ballModel,
    totalOvers: 5,
    rng: () => 0.4,
    registry: new Map(),
    onBallPersisted: (payload) => wsServer.broadcastBall(payload),
    logger: { log() {}, error() {} },
  });

  await simulator.ensureDemoMatch();

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const wsBaseUrl = `ws://127.0.0.1:${port}/ws`;

  return {
    server,
    wsServer,
    simulator,
    matchModel,
    ballModel,
    wsBaseUrl,
    async close() {
      simulator.stop();
      await wsServer.close();
      await new Promise((resolve) => server.close(resolve));
    },
  };
}

function connectWsClient(url) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(url);
    const messages = [];
    const waiters = [];

    ws.on('message', (raw) => {
      const parsed = JSON.parse(String(raw));
      messages.push(parsed);
      for (let i = waiters.length - 1; i >= 0; i -= 1) {
        if (waiters[i].predicate(parsed, messages)) {
          const [w] = waiters.splice(i, 1);
          clearTimeout(w.timer);
          w.resolve(parsed);
        }
      }
    });

    ws.once('open', () => {
      resolve({
        ws,
        messages,
        waitFor(predicate, timeoutMs = 2000) {
          const already = messages.find((m) => predicate(m, messages));
          if (already) return Promise.resolve(already);

          return new Promise((res, rej) => {
            const timer = setTimeout(() => {
              rej(new Error(`Timed out waiting for WS message (${messages.length} received)`));
            }, timeoutMs);
            waiters.push({ predicate, resolve: res, timer });
          });
        },
        close() {
          return new Promise((res) => {
            if (ws.readyState === WebSocket.CLOSED) return res();
            ws.once('close', res);
            ws.close();
          });
        },
      });
    });

    ws.once('error', reject);
  });
}

test('WS connects, rejects invalid params, broadcasts to same match only, and skips failed DB writes', async () => {
  const otherMatchId = createObjectId();
  const ctx = await startWsTestHarness();

  // Seed a second isolated match
  await ctx.matchModel.create({
    ...createDemoMatchSeed(),
    _id: otherMatchId,
    slug: undefined,
    title: 'Other Match',
  });

  try {
    // Reject invalid query
    const badWs = new WebSocket(`${ctx.wsBaseUrl}?matchId=invalid-id`);
    const badResult = await new Promise((resolve) => {
      let errMsg = null;
      badWs.on('message', (raw) => {
        errMsg = JSON.parse(String(raw));
      });
      badWs.on('close', (code) => resolve({ code, errMsg }));
    });
    assert.equal(badResult.code, 1008);
    assert.equal(badResult.errMsg.code, 'VALIDATION_ERROR');

    // Subscribe client A to demo and client B to otherMatchId
    const clientA = await connectWsClient(`${ctx.wsBaseUrl}?matchId=demo&since=0`);
    const clientB = await connectWsClient(`${ctx.wsBaseUrl}?matchId=${otherMatchId}&since=0`);

    await clientA.waitFor((m) => m.type === 'replay_complete');
    await clientB.waitFor((m) => m.type === 'replay_complete');

    // Persist balls on demo -> only clientA receives them with exact JSON contract
    await ctx.simulator.tick();
    await ctx.simulator.tick();

    const msg1 = await clientA.waitFor((m) => m.type === 'ball' && m.seq === 1);
    const msg2 = await clientA.waitFor((m) => m.type === 'ball' && m.seq === 2);

    assert.equal(msg1.type, 'ball');
    assert.equal(msg1.seq, 1);
    assert.equal(msg1.matchId, 'demo');
    assert.equal(msg2.seq, 2);

    await new Promise((r) => setTimeout(r, 40));
    const bBalls = clientB.messages.filter((m) => m.type === 'ball');
    assert.equal(bBalls.length, 0);

    // Failed MongoDB write must NOT broadcast
    const originalCreate = ctx.ballModel.create;
    ctx.ballModel.create = async () => {
      throw new Error('DB persistence failed');
    };
    await assert.rejects(() => ctx.simulator.tick(), /DB persistence failed/);
    ctx.ballModel.create = originalCreate;

    await new Promise((r) => setTimeout(r, 40));
    assert.equal(clientA.messages.filter((m) => m.type === 'ball').length, 2);

    await clientA.close();
    await clientB.close();
  } finally {
    await ctx.close();
  }
});

test('WS disconnect, offline ball generation, reconnect replay ascending, zero missing/duplicates, and multi-client latency', async () => {
  const ctx = await startWsTestHarness();

  try {
    const client1 = await connectWsClient(`${ctx.wsBaseUrl}?matchId=demo&since=0`);
    await client1.waitFor((m) => m.type === 'replay_complete');

    // Receive live balls 1 & 2
    await ctx.simulator.tick();
    await ctx.simulator.tick();
    await client1.waitFor((m) => m.type === 'ball' && m.seq === 2);

    const lastSeenSeq = 2;
    await client1.close();

    // Generate balls 3, 4, 5 while client1 is disconnected
    await ctx.simulator.tick();
    await ctx.simulator.tick();
    await ctx.simulator.tick();

    // Reconnect client1 with since=2 AND connect 3 simultaneous clients at different offsets
    const [reconnected, simClientA, simClientB] = await Promise.all([
      connectWsClient(`${ctx.wsBaseUrl}?matchId=demo&since=${lastSeenSeq}`),
      connectWsClient(`${ctx.wsBaseUrl}?matchId=demo&since=0`),
      connectWsClient(`${ctx.wsBaseUrl}?matchId=demo&since=4`),
    ]);

    await Promise.all([
      reconnected.waitFor((m) => m.type === 'replay_complete'),
      simClientA.waitFor((m) => m.type === 'replay_complete'),
      simClientB.waitFor((m) => m.type === 'replay_complete'),
    ]);

    const replayedSeqs = reconnected.messages
      .filter((m) => m.type === 'ball')
      .map((m) => m.seq);
    assert.deepEqual(replayedSeqs, [3, 4, 5]);

    const allSeqsClientA = simClientA.messages
      .filter((m) => m.type === 'ball')
      .map((m) => m.seq);
    assert.deepEqual(allSeqsClientA, [1, 2, 3, 4, 5]);

    const seqsClientB = simClientB.messages
      .filter((m) => m.type === 'ball')
      .map((m) => m.seq);
    assert.deepEqual(seqsClientB, [5]);

    // Measure live broadcast delivery latency across 10 balls
    const latenciesMs = [];
    for (let nextSeq = 6; nextSeq <= 15; nextSeq += 1) {
      const start = performance.now();
      await ctx.simulator.tick();
      await Promise.all([
        reconnected.waitFor((m) => m.type === 'ball' && m.seq === nextSeq),
        simClientA.waitFor((m) => m.type === 'ball' && m.seq === nextSeq),
        simClientB.waitFor((m) => m.type === 'ball' && m.seq === nextSeq),
      ]);
      latenciesMs.push(performance.now() - start);
    }

    const avgLatency =
      latenciesMs.reduce((sum, v) => sum + v, 0) / latenciesMs.length;
    const maxLatency = Math.max(...latenciesMs);
    console.log(
      `[WS Latency Test] 10 balls x 3 simultaneous clients: avg=${avgLatency.toFixed(
        2
      )}ms, max=${maxLatency.toFixed(2)}ms`
    );

    const finalReconnectedSeqs = reconnected.messages
      .filter((m) => m.type === 'ball')
      .map((m) => m.seq);
    assert.deepEqual(
      finalReconnectedSeqs,
      [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]
    );
    assert.equal(new Set(finalReconnectedSeqs).size, finalReconnectedSeqs.length);

    await reconnected.close();
    await simClientA.close();
    await simClientB.close();
  } finally {
    await ctx.close();
  }
});

test('WS replay-to-live race condition: live events during slow DB replay are buffered, sorted, deduped, and never lost', async () => {
  const ballModel = createInMemoryBallModel();
  const baseFind = ballModel.find.bind(ballModel);

  // Inject controlled async delay on replay query to force live ticks mid-replay
  let delayReplayMs = 0;
  ballModel.find = (filter) => {
    const chain = baseFind(filter);
    const origSort = chain.sort.bind(chain);
    chain.sort = async (spec) => {
      const result = await origSort(spec);
      if (delayReplayMs > 0) {
        await new Promise((r) => setTimeout(r, delayReplayMs));
      }
      return result;
    };
    return chain;
  };

  const ctx = await startWsTestHarness({ ballModel });

  try {
    // Pre-generate balls 1, 2, 3
    await ctx.simulator.tick();
    await ctx.simulator.tick();
    await ctx.simulator.tick();

    // Enable 80ms DB delay during replay
    delayReplayMs = 80;
    const clientPromise = connectWsClient(`${ctx.wsBaseUrl}?matchId=demo&since=1`);

    // Wait briefly so connection registers, then generate live balls 4 & 5 WHILE replay query is awaiting!
    await new Promise((r) => setTimeout(r, 20));
    await ctx.simulator.tick(); // seq 4 (arrives mid-replay)
    await ctx.simulator.tick(); // seq 5 (arrives mid-replay)

    const client = await clientPromise;
    await client.waitFor((m) => m.type === 'replay_complete');

    // Now generate ball 6 after transitioning to live mode
    delayReplayMs = 0;
    await ctx.simulator.tick(); // seq 6 (live)
    await client.waitFor((m) => m.type === 'ball' && m.seq === 6);

    const receivedSeqs = client.messages
      .filter((m) => m.type === 'ball')
      .map((m) => m.seq);

    // Must be strictly [2, 3, 4, 5, 6] with ZERO missing and ZERO duplicates!
    assert.deepEqual(receivedSeqs, [2, 3, 4, 5, 6]);
    assert.equal(new Set(receivedSeqs).size, 5);

    await client.close();
  } finally {
    await ctx.close();
  }
});

test('WS heartbeat cleans up stale clients and safely handles disconnect during replay', async () => {
  const ballModel = createInMemoryBallModel();
  const baseFind = ballModel.find.bind(ballModel);

  let delayReplayMs = 0;
  ballModel.find = (filter) => {
    const chain = baseFind(filter);
    const origSort = chain.sort.bind(chain);
    chain.sort = async (spec) => {
      const result = await origSort(spec);
      if (delayReplayMs > 0) {
        await new Promise((r) => setTimeout(r, delayReplayMs));
      }
      return result;
    };
    return chain;
  };

  const ctx = await startWsTestHarness({
    ballModel,
    heartbeatIntervalMs: 45,
  });

  try {
    await ctx.simulator.tick();

    // 1. Stale client that suppresses pong replies
    const staleWs = new WebSocket(`${ctx.wsBaseUrl}?matchId=demo&since=0`);
    // Override ws internal pong handler by disabling auto-pong via pause / monkey-patch
    staleWs.pong = () => {};
    await new Promise((resolve) => staleWs.once('open', resolve));

    // Active healthy client (responds to ping automatically)
    const healthyClient = await connectWsClient(`${ctx.wsBaseUrl}?matchId=demo&since=0`);
    await healthyClient.waitFor((m) => m.type === 'replay_complete');

    // Wait for 2+ heartbeat intervals so staleWs is terminated
    await new Promise((resolve) => {
      if (staleWs.readyState === WebSocket.CLOSED) return resolve();
      staleWs.once('close', resolve);
    });

    assert.equal(ctx.wsServer.roomManager.getClientCount('demo'), 1);

    // 2. Disconnect mid-replay cleanly without crashing server
    delayReplayMs = 80;
    const abortingWs = new WebSocket(`${ctx.wsBaseUrl}?matchId=demo&since=0`);
    await new Promise((resolve) => abortingWs.once('open', resolve));
    abortingWs.terminate();
    await new Promise((r) => setTimeout(r, 120));

    assert.equal(ctx.wsServer.roomManager.getClientCount('demo'), 1);

    await healthyClient.close();
    await new Promise((r) => setTimeout(r, 30));
    assert.equal(ctx.wsServer.roomManager.getClientCount('demo'), 0);
  } finally {
    await ctx.close();
  }
});
