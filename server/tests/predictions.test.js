import test from 'node:test';
import assert from 'node:assert/strict';
import createPredictionService, {
  getBucketForRuns,
  isOverLocked,
  scoreBucketPrediction,
} from '../src/services/predictionService.js';
import createLeaderboardService from '../src/services/leaderboardService.js';
import createSimulatorService from '../src/services/simulatorService.js';
import {
  createInMemoryBallModel,
  createInMemoryMatchModel,
  createInMemoryPredictionModel,
  createInMemoryUserModel,
  startIsolatedServer,
} from './helpers/inMemoryStore.js';

async function signupFan(baseUrl, { name, email }) {
  const res = await fetch(`${baseUrl}/api/auth/signup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name,
      email,
      password: 'StrongPassword123!',
    }),
  });
  const body = await res.json();
  assert.equal(res.status, 201);
  return body;
}

test('Bucket scoring awards 10 for exact, 3 for adjacent, and 0 for incorrect', () => {
  assert.equal(getBucketForRuns(0), '0-5');
  assert.equal(getBucketForRuns(5), '0-5');
  assert.equal(getBucketForRuns(6), '6-10');
  assert.equal(getBucketForRuns(10), '6-10');
  assert.equal(getBucketForRuns(11), '11+');

  // Correct bucket = 10 pts
  assert.deepEqual(scoreBucketPrediction('0-5', 4), {
    actualRuns: 4,
    actualBucket: '0-5',
    pointsAwarded: 10,
    isCorrect: true,
  });
  assert.deepEqual(scoreBucketPrediction('6-10', 10), {
    actualRuns: 10,
    actualBucket: '6-10',
    pointsAwarded: 10,
    isCorrect: true,
  });
  assert.deepEqual(scoreBucketPrediction('11+', 15), {
    actualRuns: 15,
    actualBucket: '11+',
    pointsAwarded: 10,
    isCorrect: true,
  });

  // Adjacent bucket = 3 pts
  assert.deepEqual(scoreBucketPrediction('0-5', 8), {
    actualRuns: 8,
    actualBucket: '6-10',
    pointsAwarded: 3,
    isCorrect: false,
  });
  assert.deepEqual(scoreBucketPrediction('6-10', 3), {
    actualRuns: 3,
    actualBucket: '0-5',
    pointsAwarded: 3,
    isCorrect: false,
  });
  assert.deepEqual(scoreBucketPrediction('6-10', 14), {
    actualRuns: 14,
    actualBucket: '11+',
    pointsAwarded: 3,
    isCorrect: false,
  });
  assert.deepEqual(scoreBucketPrediction('11+', 7), {
    actualRuns: 7,
    actualBucket: '6-10',
    pointsAwarded: 3,
    isCorrect: false,
  });

  // Incorrect bucket (non-adjacent) = 0 pts
  assert.deepEqual(scoreBucketPrediction('0-5', 12), {
    actualRuns: 12,
    actualBucket: '11+',
    pointsAwarded: 0,
    isCorrect: false,
  });
  assert.deepEqual(scoreBucketPrediction('11+', 2), {
    actualRuns: 2,
    actualBucket: '0-5',
    pointsAwarded: 0,
    isCorrect: false,
  });
});

test('Prediction API enforces auth, validation, duplicate prevention, concurrency safety, and over locking', async () => {
  const matchModel = createInMemoryMatchModel();
  const ballModel = createInMemoryBallModel();
  const userModel = createInMemoryUserModel();
  const predictionModel = createInMemoryPredictionModel();

  const simulator = createSimulatorService({
    matchModel,
    ballModel,
    totalOvers: 5,
    registry: new Map(),
    logger: { log() {}, error() {} },
  });
  await simulator.ensureDemoMatch();

  const ctx = await startIsolatedServer({
    userModel,
    matchModel,
    ballModel,
    predictionModel,
  });

  try {
    // 1. Unauthenticated request blocked
    const unauthRes = await fetch(`${ctx.baseUrl}/api/matches/demo/predictions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ innings: 1, over: 1, bucket: '6-10' }),
    });
    assert.equal(unauthRes.status, 401);

    const fan = await signupFan(ctx.baseUrl, {
      name: 'Rahul Sharma',
      email: 'rahul.pred@example.com',
    });

    // 2. Invalid bucket rejected
    const badBucket = await fetch(`${ctx.baseUrl}/api/matches/demo/predictions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${fan.token}`,
      },
      body: JSON.stringify({ innings: 1, over: 2, bucket: '100+' }),
    });
    assert.equal(badBucket.status, 400);

    // 3. Valid prediction before over starts
    const validRes = await fetch(`${ctx.baseUrl}/api/matches/demo/predictions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${fan.token}`,
      },
      body: JSON.stringify({ innings: 1, over: 1, bucket: '6-10' }),
    });
    const validBody = await validRes.json();
    assert.equal(validRes.status, 201);
    assert.equal(validBody.prediction.status, 'pending');
    assert.equal(validBody.prediction.bucket, '6-10');

    // 4. Duplicate submission rejected (409)
    const dupRes = await fetch(`${ctx.baseUrl}/api/matches/demo/predictions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${fan.token}`,
      },
      body: JSON.stringify({ innings: 1, over: 1, bucket: '0-5' }),
    });
    const dupBody = await dupRes.json();
    assert.equal(dupRes.status, 409);
    assert.equal(dupBody.error.code, 'DUPLICATE_PREDICTION');

    // 5. Concurrent duplicate submissions for Over 2 -> only ONE succeeds, second fails with 409
    const [c1, c2] = await Promise.all([
      fetch(`${ctx.baseUrl}/api/matches/demo/predictions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${fan.token}`,
        },
        body: JSON.stringify({ innings: 1, over: 2, bucket: '0-5' }),
      }),
      fetch(`${ctx.baseUrl}/api/matches/demo/predictions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${fan.token}`,
        },
        body: JSON.stringify({ innings: 1, over: 2, bucket: '11+' }),
      }),
    ]);
    const statuses = [c1.status, c2.status].sort();
    assert.deepEqual(statuses, [201, 409]);

    // 6. Once Over 1 starts (even via a wide ball!), Over 1 is locked; Over 3 stays open
    await simulator.tick({ runsBat: 0, extrasType: 'wide', extras: 1 });
    const fan2 = await signupFan(ctx.baseUrl, {
      name: 'Priya Nair',
      email: 'priya.pred@example.com',
    });

    const lockedOver1 = await fetch(`${ctx.baseUrl}/api/matches/demo/predictions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${fan2.token}`,
      },
      body: JSON.stringify({ innings: 1, over: 1, bucket: '6-10' }),
    });
    const lockedBody = await lockedOver1.json();
    assert.equal(lockedOver1.status, 409);
    assert.equal(lockedBody.error.code, 'OVER_LOCKED');

    // Over 3 still open
    const openOver3 = await fetch(`${ctx.baseUrl}/api/matches/demo/predictions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${fan2.token}`,
      },
      body: JSON.stringify({ innings: 1, over: 3, bucket: '11+' }),
    });
    assert.equal(openOver3.status, 201);

    // Check isOverLocked helper directly after completing Over 1
    let demoDoc = await matchModel.findOne({ slug: 'demo' });
    assert.equal(isOverLocked(demoDoc, 1, 1), true);
    assert.equal(isOverLocked(demoDoc, 1, 2), false);
  } finally {
    await ctx.close();
  }
});

test('Prediction settlement scores overs once (idempotent under concurrency) and ranks leaderboard accurately', async () => {
  const matchModel = createInMemoryMatchModel();
  const ballModel = createInMemoryBallModel();
  const userModel = createInMemoryUserModel();
  const predictionModel = createInMemoryPredictionModel();

  const predictionService = createPredictionService({
    predictionModel,
    matchModel,
    userModel,
  });
  const leaderboardService = createLeaderboardService({
    predictionModel,
    matchModel,
    userModel,
  });

  const simulator = createSimulatorService({
    matchModel,
    ballModel,
    totalOvers: 5,
    registry: new Map(),
    onOverComplete: async ({ matchId, matchCycle, innings, over, runs }) => {
      await predictionService.settleOverPredictions({
        matchId,
        matchCycle,
        innings,
        over,
        actualRuns: runs,
      });
    },
    logger: { log() {}, error() {} },
  });
  await simulator.ensureDemoMatch();

  const ctx = await startIsolatedServer({
    userModel,
    matchModel,
    ballModel,
    predictionModel,
  });

  try {
    const rahul = await signupFan(ctx.baseUrl, {
      name: 'Rahul',
      email: 'rahul.lb@example.com',
    });
    const priya = await signupFan(ctx.baseUrl, {
      name: 'Priya',
      email: 'priya.lb@example.com',
    });
    const kabir = await signupFan(ctx.baseUrl, {
      name: 'Kabir',
      email: 'kabir.lb@example.com',
    });

    // All three predict Innings 1 Over 1:
    // Rahul -> '6-10' (exact when actual is 8 -> 10 pts, 1 correct)
    // Priya -> '0-5'  (adjacent when actual is 8 -> 3 pts, 0 correct)
    // Kabir -> '11+'  (adjacent when actual is 8 -> 3 pts, 0 correct)
    await fetch(`${ctx.baseUrl}/api/matches/demo/predictions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${rahul.token}` },
      body: JSON.stringify({ innings: 1, over: 1, bucket: '6-10' }),
    });
    await fetch(`${ctx.baseUrl}/api/matches/demo/predictions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${priya.token}` },
      body: JSON.stringify({ innings: 1, over: 1, bucket: '0-5' }),
    });
    await fetch(`${ctx.baseUrl}/api/matches/demo/predictions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${kabir.token}` },
      body: JSON.stringify({ innings: 1, over: 1, bucket: '11+' }),
    });

    // Predict Over 2 before it starts:
    // Rahul -> '0-5' (incorrect when actual is 12 -> 0 pts)
    // Priya -> '11+' (exact when actual is 12 -> +10 pts => total 13 pts, 1 correct)
    // Kabir -> '0-5' (incorrect when actual is 12 -> 0 pts)
    await fetch(`${ctx.baseUrl}/api/matches/demo/predictions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${rahul.token}` },
      body: JSON.stringify({ innings: 1, over: 2, bucket: '0-5' }),
    });
    await fetch(`${ctx.baseUrl}/api/matches/demo/predictions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${priya.token}` },
      body: JSON.stringify({ innings: 1, over: 2, bucket: '11+' }),
    });
    await fetch(`${ctx.baseUrl}/api/matches/demo/predictions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${kabir.token}` },
      body: JSON.stringify({ innings: 1, over: 2, bucket: '0-5' }),
    });

    // Bowl Over 1: 4 + 2 + 1 + 1 + 0 + 0 = 8 runs ('6-10')
    for (const runsBat of [4, 2, 1, 1, 0, 0]) {
      await simulator.tick({ runsBat });
    }

    // Attempt concurrent duplicate settlement on Over 1 -> MUST NOT double-award points!
    const [dupSettleA, dupSettleB] = await Promise.all([
      predictionService.settleOverPredictions({
        matchId: 'demo',
        matchCycle: 1,
        innings: 1,
        over: 1,
        actualRuns: 8,
      }),
      predictionService.settleOverPredictions({
        matchId: 'demo',
        matchCycle: 1,
        innings: 1,
        over: 1,
        actualRuns: 8,
      }),
    ]);
    assert.equal(dupSettleA.settledCount, 0);
    assert.equal(dupSettleB.settledCount, 0);

    // Bowl Over 2: six 2s = 12 runs ('11+')
    for (let i = 0; i < 6; i += 1) {
      await simulator.tick({ runsBat: 2 });
    }

    // Verify GET /api/matches/demo/leaderboard rankings
    const lbRes = await fetch(`${ctx.baseUrl}/api/matches/demo/leaderboard`);
    const lbBody = await lbRes.json();
    assert.equal(lbRes.status, 200);
    assert.equal(lbBody.data.matchId, 'demo');

    const entries = lbBody.data.entries;
    assert.equal(entries.length, 3);

    // Rank 1: Priya (3 + 10 = 13 pts, 1 correct)
    assert.equal(entries[0].rank, 1);
    assert.equal(entries[0].name, 'Priya');
    assert.equal(entries[0].totalPoints, 13);
    assert.equal(entries[0].correctPredictions, 1);

    // Rank 2: Rahul (10 + 0 = 10 pts, 1 correct)
    assert.equal(entries[1].rank, 2);
    assert.equal(entries[1].name, 'Rahul');
    assert.equal(entries[1].totalPoints, 10);
    assert.equal(entries[1].correctPredictions, 1);

    // Rank 3: Kabir (3 + 0 = 3 pts, 0 correct)
    assert.equal(entries[2].rank, 3);
    assert.equal(entries[2].name, 'Kabir');
    assert.equal(entries[2].totalPoints, 3);
    assert.equal(entries[2].correctPredictions, 0);

    // Verify User totals were NOT double-incremented
    const priyaUser = await userModel.findById(priya.user.id);
    assert.equal(priyaUser.totalPoints, 13);
    assert.equal(priyaUser.exactPredictions, 1);
    assert.equal(priyaUser.predictionsCount, 2);

    // Verify GET /api/matches/demo/predictions/me
    const myRes = await fetch(`${ctx.baseUrl}/api/matches/demo/predictions/me`, {
      headers: { Authorization: `Bearer ${priya.token}` },
    });
    const myBody = await myRes.json();
    assert.equal(myRes.status, 200);
    assert.equal(myBody.data.predictions.length, 2);
    assert.ok(myBody.data.predictions.every((p) => p.status === 'settled'));

    // Also verify service directly matches API output
    const directLb = await leaderboardService.getMatchLeaderboard('demo');
    assert.deepEqual(directLb.entries, entries);
  } finally {
    await ctx.close();
  }
});
