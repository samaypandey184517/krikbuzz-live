import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import WebSocket from 'ws';
import createGeminiClient from '../src/config/gemini.js';
import createPredictionService from '../src/services/predictionService.js';
import createLeaderboardService from '../src/services/leaderboardService.js';
import createSimulatorService from '../src/services/simulatorService.js';
import createAiService from '../src/services/aiService.js';
import { seedAdminAccount } from '../src/scripts/seedAdmin.js';
import attachWebSocketServer from '../src/ws/wsServer.js';
import {
  createInMemoryAiInteractionModel,
  createInMemoryBallModel,
  createInMemoryMatchModel,
  createInMemoryPredictionModel,
  createInMemoryUserModel,
  startIsolatedServer,
} from './helpers/inMemoryStore.js';
import { createDemoMatchSeed } from '../src/services/cricketScoringService.js';

function waitForEvent(ws, predicate, timeoutMs = 2000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      ws.off('message', onMsg);
      reject(new Error('Timed out waiting for WS event'));
    }, timeoutMs);

    function onMsg(raw) {
      const parsed = JSON.parse(String(raw));
      if (predicate(parsed)) {
        clearTimeout(timer);
        ws.off('message', onMsg);
        resolve(parsed);
      }
    }
    ws.on('message', onMsg);
  });
}

test('API Contract Suite (M1-M7): all 10 required endpoints, RBAC on /simulate, and scoring/AI/chat contracts', async () => {
  const userModel = createInMemoryUserModel();
  const matchModel = createInMemoryMatchModel([createDemoMatchSeed()]);
  const ballModel = createInMemoryBallModel();
  const predictionModel = createInMemoryPredictionModel();
  const aiInteractionModel = createInMemoryAiInteractionModel();

  await seedAdminAccount({
    userModel,
    adminName: 'QA Admin',
    adminEmail: 'qaadmin@krikbuzz.local',
    adminPassword: 'StrongAdminPassword123!',
  });

  const mockGemini = createGeminiClient({
    apiKey: 'AIzaTestContractKey1234567890',
    sdkClient: {
      models: {
        async generateContent({ contents }) {
          const s = String(contents);
          if (s.includes('USER_MESSAGE:')) {
            return s.includes('toxic abuse')
              ? { text: '{"allowed": false, "reason": "Toxic message rejected"}' }
              : { text: '{"allowed": true, "reason": "Safe message"}' };
          }
          if (s.includes('BALL_DATA:')) {
            return { text: 'Crisp timing cleanly through the infield.' };
          }
          return { text: 'R. Sharma (Demo) leads the scoring charts with 6 runs.' };
        },
      },
    },
  });

  const predictionService = createPredictionService({ predictionModel, matchModel, userModel });
  const leaderboardService = createLeaderboardService({ predictionModel, matchModel, userModel });
  const aiService = createAiService({
    geminiClient: mockGemini,
    matchModel,
    ballModel,
    aiInteractionModel,
  });

  let wsServer = null;
  const simulator = createSimulatorService({
    matchModel,
    ballModel,
    registry: new Map(),
    onBallPersisted: (payload) => wsServer?.broadcastBall(payload),
    onBallAiCommentary: ({ matchId, ball }) => aiService.processBallCommentary({ matchId, ball }),
    onOverComplete: async ({ matchId, matchCycle, innings, over, runs }) => {
      const settled = await predictionService.settleOverPredictions({
        matchId,
        matchCycle,
        innings,
        over,
        actualRuns: runs,
      });
      if (settled.settledCount > 0) {
        const lb = await leaderboardService.getMatchLeaderboard(matchId);
        wsServer?.broadcastMatchEvent(matchId, {
          type: 'prediction_settled',
          over,
          runs,
          settledCount: settled.settledCount,
          entries: lb.entries,
        });
      }
    },
  });

  const ctx = await startIsolatedServer({
    userModel,
    matchModel,
    ballModel,
    predictionModel,
    aiInteractionModel,
    geminiClient: mockGemini,
    onChatApproved: ({ matchId, message }) =>
      wsServer?.broadcastMatchEvent(matchId, { type: 'chat_message', data: message }),
    onSimulateStep: ({ matchId, delivery }) => simulator.tickMatch(matchId, delivery),
  });

  wsServer = attachWebSocketServer({
    server: ctx.server,
    matchModel,
    ballModel,
  });

  try {
    // 1. GET /api/health
    const healthRes = await fetch(`${ctx.baseUrl}/api/health`);
    assert.deepEqual(await healthRes.json(), { status: 'ok' });

    // 2. POST /api/auth/signup (server locks role=fan)
    const signupRes = await fetch(`${ctx.baseUrl}/api/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'QA Fan',
        email: 'qafan@example.com',
        password: 'Password123!',
        role: 'admin',
      }),
    });
    const signupBody = await signupRes.json();
    assert.equal(signupRes.status, 201);
    assert.equal(signupBody.user.role, 'fan');

    // 3. POST /api/auth/login (fan & admin)
    const fanLoginRes = await fetch(`${ctx.baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'qafan@example.com', password: 'Password123!' }),
    });
    const fanToken = (await fanLoginRes.json()).token;
    assert.equal(fanLoginRes.status, 200);

    const adminLoginRes = await fetch(`${ctx.baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'qaadmin@krikbuzz.local', password: 'StrongAdminPassword123!' }),
    });
    const adminBody = await adminLoginRes.json();
    assert.equal(adminLoginRes.status, 200);
    assert.equal(adminBody.user.role, 'admin');
    const adminToken = adminBody.token;

    // 4. GET /api/matches
    const matchesRes = await fetch(`${ctx.baseUrl}/api/matches`);
    const matchesBody = await matchesRes.json();
    assert.equal(matchesRes.status, 200);
    assert.ok(Array.isArray(matchesBody.matches));

    // 5. POST /api/matches/:id/predictions
    const predRes = await fetch(`${ctx.baseUrl}/api/matches/demo/predictions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${fanToken}`,
      },
      body: JSON.stringify({ innings: 1, over: 1, bucket: '6-10' }),
    });
    assert.equal(predRes.status, 201);

    // 6. POST /api/matches/:id/simulate — RBAC enforcement (401 unauth, 403 fan, 404 missing match, 200 admin)
    const simUnauth = await fetch(`${ctx.baseUrl}/api/matches/demo/simulate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    assert.equal(simUnauth.status, 401);

    const simFan = await fetch(`${ctx.baseUrl}/api/matches/demo/simulate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${fanToken}`,
      },
      body: JSON.stringify({}),
    });
    assert.equal(simFan.status, 403);

    const missingObjectId = new mongoose.Types.ObjectId().toString();
    const simMissing = await fetch(`${ctx.baseUrl}/api/matches/${missingObjectId}/simulate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({}),
    });
    assert.equal(simMissing.status, 404);

    // Connect WS and complete 1st over (6 x 1-run deliveries = 6 runs -> exact '6-10' -> +10 pts)
    const port = ctx.server.address().port;
    const ws = new WebSocket(`ws://127.0.0.1:${port}/ws?matchId=demo&since=0`);
    await waitForEvent(ws, (m) => m.type === 'replay_complete');

    for (let i = 0; i < 6; i += 1) {
      const simRes = await fetch(`${ctx.baseUrl}/api/matches/demo/simulate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ runsBat: 1, extrasType: 'none', extras: 0, wicket: false }),
      });
      const simBody = await simRes.json();
      assert.equal(simRes.status, 200);
      assert.equal(simBody.ball.seq, i + 1);
    }

    // 7. GET /api/matches/:id/balls?since=<seq>
    const ballsRes = await fetch(`${ctx.baseUrl}/api/matches/demo/balls?since=3`);
    const ballsBody = await ballsRes.json();
    assert.equal(ballsRes.status, 200);
    assert.deepEqual(
      ballsBody.balls.map((b) => b.seq),
      [4, 5, 6]
    );
    assert.deepEqual(
      ballsBody.data.balls.map((b) => b.seq),
      [4, 5, 6]
    );

    // 8. GET /api/matches/:id/leaderboard
    const lbRes = await fetch(`${ctx.baseUrl}/api/matches/demo/leaderboard`);
    const lbBody = await lbRes.json();
    assert.equal(lbRes.status, 200);
    assert.equal(lbBody.entries[0].totalPoints, 10);
    assert.equal(lbBody.data.entries[0].totalPoints, 10);

    // 9. POST /api/matches/:id/chat (approved + 422 moderation rejection)
    const badChat = await fetch(`${ctx.baseUrl}/api/matches/demo/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${fanToken}`,
      },
      body: JSON.stringify({ text: 'toxic abuse here' }),
    });
    assert.equal(badChat.status, 422);

    const goodChat = await fetch(`${ctx.baseUrl}/api/matches/demo/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${fanToken}`,
      },
      body: JSON.stringify({ text: 'Nice 6-run opening over!' }),
    });
    assert.equal(goodChat.status, 201);

    // 10. POST /api/matches/:id/ask
    const askRes = await fetch(`${ctx.baseUrl}/api/matches/demo/ask`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${fanToken}`,
      },
      body: JSON.stringify({ question: 'Who is the top scorer?' }),
    });
    const askBody = await askRes.json();
    assert.equal(askRes.status, 200);
    assert.match(askBody.answer, /R\. Sharma/);

    ws.close();
  } finally {
    await wsServer.close();
    await ctx.close();
  }
});
