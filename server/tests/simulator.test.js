import test from 'node:test';
import assert from 'node:assert/strict';
import createSimulatorService from '../src/services/simulatorService.js';
import {
  createInMemoryBallModel,
  createInMemoryMatchModel,
} from './helpers/inMemoryStore.js';

test('Simulator creates demo match, persists balls before updating match, and cycles cleanly', async () => {
  const matchModel = createInMemoryMatchModel();
  const ballModel = createInMemoryBallModel();

  const simulator = createSimulatorService({
    matchModel,
    ballModel,
    totalOvers: 1, // 6 legal balls per innings for fast cycle test
    intervalMs: 50,
    rng: () => 0.4, // deterministic single outcome
    registry: new Map(),
    logger: { log() {}, error() {} },
  });

  // 1st innings: 6 balls
  for (let i = 0; i < 6; i += 1) {
    await simulator.tick();
  }
  let demoDoc = await matchModel.findOne({ slug: 'demo' });
  assert.equal(demoDoc.status, 'innings_break');
  assert.equal(demoDoc.latestSeq, 6);
  assert.equal(ballModel._items.length, 6);

  // 2nd innings: 6 balls -> completes match
  for (let i = 0; i < 6; i += 1) {
    await simulator.tick();
  }
  demoDoc = await matchModel.findOne({ slug: 'demo' });
  assert.equal(demoDoc.status, 'completed');
  assert.equal(demoDoc.latestSeq, 12);

  // Next tick resets to cycle 2 and continues seq at 13 (never resets seq!)
  const { match, ball } = await simulator.tick();
  assert.equal(match.matchCycle, 2);
  assert.equal(match.status, 'live');
  assert.equal(ball.seq, 13);
  assert.equal(match.latestSeq, 13);
});

test('Simulator recovers latestSeq after crash between Ball write and Match update', async () => {
  const matchModel = createInMemoryMatchModel();
  const ballModel = createInMemoryBallModel();

  const sim1 = createSimulatorService({
    matchModel,
    ballModel,
    totalOvers: 2,
    rng: () => 0.1,
    registry: new Map(),
    logger: { log() {}, error() {} },
  });

  await sim1.tick();
  await sim1.tick();

  // Simulate crash where ball seq=3 was written to DB, but Match.latestSeq stayed at 2
  await ballModel.create({
    matchId: 'demo',
    seq: 3,
    innings: 1,
    over: 0,
    ballNumber: 3,
    displayOver: '0.3',
    batter: 'R. Sharma (Demo)',
    bowler: 'M. Starc (Demo)',
    runs: 1,
    extras: 0,
    extrasType: 'none',
    wicket: false,
    isLegal: true,
    commentary: 'Recovered ball',
  });

  const simAfterRestart = createSimulatorService({
    matchModel,
    ballModel,
    totalOvers: 2,
    rng: () => 0.1,
    registry: new Map(),
    logger: { log() {}, error() {} },
  });

  const { ball } = await simAfterRestart.tick();
  assert.equal(ball.seq, 4);
});

test('Simulator fails safely without advancing Match when Ball persistence fails', async () => {
  const matchModel = createInMemoryMatchModel();
  const ballModel = createInMemoryBallModel();

  const sim = createSimulatorService({
    matchModel,
    ballModel,
    registry: new Map(),
    logger: { log() {}, error() {} },
  });

  await sim.ensureDemoMatch();
  const originalCreate = ballModel.create;
  ballModel.create = async () => {
    throw new Error('Simulated MongoDB write failure');
  };

  await assert.rejects(() => sim.tick(), /Simulated MongoDB write failure/);

  const matchDoc = await matchModel.findOne({ slug: 'demo' });
  assert.equal(matchDoc.latestSeq, 0);
  ballModel.create = originalCreate;
});

test('Simulator prevents duplicate timers and auto-generates deliveries on interval', async () => {
  const matchModel = createInMemoryMatchModel();
  const ballModel = createInMemoryBallModel();
  const sharedRegistry = new Map();

  const simA = createSimulatorService({
    matchModel,
    ballModel,
    intervalMs: 40,
    rng: () => 0.1,
    registry: sharedRegistry,
    logger: { log() {}, error() {} },
  });
  const simB = createSimulatorService({
    matchModel,
    ballModel,
    intervalMs: 40,
    rng: () => 0.1,
    registry: sharedRegistry,
    logger: { log() {}, error() {} },
  });

  const firstStart = await simA.start();
  const duplicateStart = await simB.start();

  assert.equal(firstStart.started, true);
  assert.equal(duplicateStart.started, false);
  assert.equal(duplicateStart.reason, 'already_running');
  assert.equal(sharedRegistry.size, 1);

  await new Promise((resolve) => setTimeout(resolve, 140));
  simA.stop();

  assert.equal(simA.isRunning(), false);
  assert.ok(ballModel._items.length >= 2);
});

test('Simulator prunes old demo balls past retentionLimit on cycle reset while keeping latestSeq unbroken', async () => {
  const matchModel = createInMemoryMatchModel();
  const ballModel = createInMemoryBallModel();

  const sim = createSimulatorService({
    matchModel,
    ballModel,
    totalOvers: 1,
    retentionLimit: 6,
    rng: () => 0.1,
    registry: new Map(),
    logger: { log() {}, error() {} },
  });

  // 1 over per innings -> 12 balls complete match cycle 1, 13th ball triggers reset & retention prune
  for (let i = 0; i < 13; i += 1) {
    await sim.tick({ runsBat: 1, extrasType: 'none', extras: 0, wicket: false });
  }
  await new Promise((r) => setTimeout(r, 20));

  const matchDoc = await matchModel.findOne({ slug: 'demo' });
  assert.equal(matchDoc.matchCycle, 2);
  assert.equal(matchDoc.latestSeq, 13);
  assert.ok(ballModel._items.length <= 7);
});
