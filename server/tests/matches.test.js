import test from 'node:test';
import assert from 'node:assert/strict';
import createSimulatorService from '../src/services/simulatorService.js';
import {
  createInMemoryBallModel,
  createInMemoryMatchModel,
  createObjectId,
  startIsolatedServer,
} from './helpers/inMemoryStore.js';

test('GET /api/matches handles empty collection cleanly', async () => {
  const ctx = await startIsolatedServer();
  try {
    const res = await fetch(`${ctx.baseUrl}/api/matches`);
    const body = await res.json();

    assert.equal(res.status, 200);
    assert.equal(body.success, true);
    assert.deepEqual(body.data.matches, []);
  } finally {
    await ctx.close();
  }
});

test('Matches and replay balls endpoints return demo match, sort ascending by seq, and validate inputs', async () => {
  const matchModel = createInMemoryMatchModel();
  const ballModel = createInMemoryBallModel();

  const simulator = createSimulatorService({
    matchModel,
    ballModel,
    totalOvers: 5,
    rng: () => 0.5,
    registry: new Map(),
    logger: { log() {}, error() {} },
  });

  await simulator.tick();
  await simulator.tick();
  await simulator.tick();

  const ctx = await startIsolatedServer({ matchModel, ballModel });
  try {
    const listRes = await fetch(`${ctx.baseUrl}/api/matches`);
    const listBody = await listRes.json();
    assert.equal(listRes.status, 200);
    assert.equal(listBody.data.matches.length, 1);

    const demoMatch = listBody.data.matches[0];
    assert.equal(demoMatch.id, 'demo');
    assert.equal(demoMatch.isDemo, true);
    assert.equal(demoMatch.status, 'live');
    assert.equal(demoMatch.score.overs, '0.3');
    assert.equal(typeof demoMatch.score.runRate, 'number');

    const singleRes = await fetch(`${ctx.baseUrl}/api/matches/demo`);
    const singleBody = await singleRes.json();
    assert.equal(singleRes.status, 200);
    assert.equal(singleBody.data.match.id, 'demo');
    assert.equal(singleBody.data.match.latestSeq, 3);

    // Initial fetch (since=0)
    const allBallsRes = await fetch(`${ctx.baseUrl}/api/matches/demo/balls?since=0`);
    const allBallsBody = await allBallsRes.json();
    assert.equal(allBallsRes.status, 200);
    assert.deepEqual(
      allBallsBody.data.balls.map((b) => b.seq),
      [1, 2, 3]
    );

    // Incremental replay fetch (since=1)
    const replayRes = await fetch(`${ctx.baseUrl}/api/matches/demo/balls?since=1`);
    const replayBody = await replayRes.json();
    assert.equal(replayRes.status, 200);
    assert.deepEqual(
      replayBody.data.balls.map((b) => b.seq),
      [2, 3]
    );

    // Invalid since param
    const badSince = await fetch(`${ctx.baseUrl}/api/matches/demo/balls?since=-5`);
    assert.equal(badSince.status, 400);

    const nanSince = await fetch(`${ctx.baseUrl}/api/matches/demo/balls?since=abc`);
    assert.equal(nanSince.status, 400);

    // Invalid match ID & unknown match ID
    const badId = await fetch(`${ctx.baseUrl}/api/matches/not-an-object-id`);
    assert.equal(badId.status, 400);

    const missingId = await fetch(`${ctx.baseUrl}/api/matches/${createObjectId()}`);
    assert.equal(missingId.status, 404);

    const missingBalls = await fetch(`${ctx.baseUrl}/api/matches/${createObjectId()}/balls`);
    assert.equal(missingBalls.status, 404);

    const malformedJsonRes = await fetch(`${ctx.baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{"badJson": ',
    });
    assert.equal(malformedJsonRes.status, 400);
  } finally {
    await ctx.close();
  }
});
