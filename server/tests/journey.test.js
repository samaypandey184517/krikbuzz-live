import test from 'node:test';
import assert from 'node:assert/strict';
import WebSocket from 'ws';
import createGeminiClient from '../src/config/gemini.js';
import createPredictionService from '../src/services/predictionService.js';
import createLeaderboardService from '../src/services/leaderboardService.js';
import createSimulatorService from '../src/services/simulatorService.js';
import createAiService from '../src/services/aiService.js';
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

function collectWsEvents(ws) {
  const events = [];
  ws.on('message', (raw) => {
    events.push(JSON.parse(String(raw)));
  });
  return events;
}

function waitForCondition(fn, timeoutMs = 2500) {
  return new Promise((resolve, reject) => {
    const start = Date.now();
    const check = () => {
      if (fn()) return resolve();
      if (Date.now() - start > timeoutMs) {
        return reject(new Error('Timed out waiting for condition'));
      }
      setTimeout(check, 15);
    };
    check();
  });
}

test('Full E2E user journey: signup -> login -> live match + WS replay -> prediction -> over settlement + leaderboard -> chat + WS -> Ask the Match', async () => {
  const userModel = createInMemoryUserModel();
  const matchModel = createInMemoryMatchModel([createDemoMatchSeed()]);
  const ballModel = createInMemoryBallModel();
  const predictionModel = createInMemoryPredictionModel();
  const aiInteractionModel = createInMemoryAiInteractionModel();

  const mockGemini = createGeminiClient({
    apiKey: 'AIzaTestJourneyKey1234567890',
    model: 'gemini-flash-latest',
    sdkClient: {
      models: {
        async generateContent({ contents }) {
          const text = String(contents);
          if (text.includes('USER_MESSAGE:')) {
            return { text: '{"allowed": true, "reason": "Clean sports message"}' };
          }
          if (text.includes('BALL_DATA:')) {
            return { text: 'Clean strike down the ground for boundaries!' };
          }
          if (text.includes('MATCH_FACTS:')) {
            return { text: 'R. Sharma (Demo) is currently the top scorer with 12 runs.' };
          }
          return { text: 'Ok' };
        },
      },
    },
  });

  let wsServer = null;
  const ctx = await startIsolatedServer({
    userModel,
    matchModel,
    ballModel,
    predictionModel,
    aiInteractionModel,
    geminiClient: mockGemini,
    onChatApproved: ({ matchId, message }) => {
      wsServer?.broadcastMatchEvent(matchId, {
        type: 'chat_message',
        data: message,
      });
    },
  });

  wsServer = attachWebSocketServer({
    server: ctx.server,
    matchModel,
    ballModel,
  });

  const predictionService = createPredictionService({ predictionModel, matchModel, userModel });
  const leaderboardService = createLeaderboardService({ predictionModel, matchModel, userModel });
  const aiService = createAiService({
    geminiClient: mockGemini,
    matchModel,
    ballModel,
    aiInteractionModel,
  });

  const simulator = createSimulatorService({
    matchModel,
    ballModel,
    registry: new Map(),
    onBallPersisted: (payload) => wsServer.broadcastBall(payload),
    onBallAiCommentary: ({ matchId, ball }) =>
      aiService.processBallCommentary({
        matchId,
        ball,
        onUpdate: (update) =>
          wsServer.broadcastMatchEvent(update.matchId, {
            type: 'ai_commentary_update',
            ...update,
          }),
      }),
    onOverComplete: async ({ matchId, matchCycle, innings, over, runs }) => {
      const result = await predictionService.settleOverPredictions({
        matchId,
        matchCycle,
        innings,
        over,
        actualRuns: runs,
      });
      if (result.settledCount > 0) {
        const lb = await leaderboardService.getMatchLeaderboard(matchId);
        wsServer.broadcastMatchEvent(matchId, {
          type: 'prediction_settled',
          matchId,
          matchCycle,
          innings,
          over,
          runs,
          settledCount: result.settledCount,
          entries: lb.entries,
        });
      }
    },
  });

  try {
    // 1. Signup
    const signupRes = await fetch(`${ctx.baseUrl}/api/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Journey Fan',
        email: 'journey@example.com',
        password: 'Password123!',
      }),
    });
    assert.equal(signupRes.status, 201);

    // 2. Login
    const loginRes = await fetch(`${ctx.baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'journey@example.com',
        password: 'Password123!',
      }),
    });
    const loginBody = await loginRes.json();
    assert.equal(loginRes.status, 200);
    const token = loginBody.token;
    assert.ok(token);

    // Verify /api/auth/me persistence check
    const meRes = await fetch(`${ctx.baseUrl}/api/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(meRes.status, 200);

    // 3. Initial match list + submit prediction before Over 1 starts
    const matchesRes = await fetch(`${ctx.baseUrl}/api/matches`);
    const matchesBody = await matchesRes.json();
    assert.equal(matchesRes.status, 200);
    assert.equal(matchesBody.data.matches[0].id, 'demo');

    const predRes = await fetch(`${ctx.baseUrl}/api/matches/demo/predictions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ innings: 1, over: 1, bucket: '11+' }),
    });
    assert.equal(predRes.status, 201);

    // 4. Connect WS client & complete Over 1 (six 2-run deliveries = 12 runs -> 11+ bucket -> +10 pts!)
    const port = ctx.server.address().port;
    const ws = new WebSocket(`ws://127.0.0.1:${port}/ws?matchId=demo&since=0`);
    const wsEvents = collectWsEvents(ws);
    await waitForCondition(() => wsEvents.some((e) => e.type === 'replay_complete'));

    for (let i = 0; i < 6; i += 1) {
      await simulator.tick({
        runsBat: 2,
        extrasType: 'none',
        extras: 0,
        wicket: false,
      });
    }

    await waitForCondition(
      () =>
        wsEvents.filter((e) => e.type === 'ball').length === 6 &&
        wsEvents.some((e) => e.type === 'prediction_settled') &&
        wsEvents.some((e) => e.type === 'ai_commentary_update')
    );

    // 5. Verify leaderboard updated with 10 pts
    const lbRes = await fetch(`${ctx.baseUrl}/api/matches/demo/leaderboard`);
    const lbBody = await lbRes.json();
    assert.equal(lbRes.status, 200);
    assert.equal(lbBody.data.entries.length, 1);
    assert.equal(lbBody.data.entries[0].name, 'Journey Fan');
    assert.equal(lbBody.data.entries[0].totalPoints, 10);
    assert.equal(lbBody.data.entries[0].rank, 1);

    // 6. Post Fan Chat message & verify WS broadcast
    const chatRes = await fetch(`${ctx.baseUrl}/api/matches/demo/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ text: '12 runs in the first over!' }),
    });
    assert.equal(chatRes.status, 201);
    await waitForCondition(() => wsEvents.some((e) => e.type === 'chat_message'));

    // 7. Ask the Match
    const askRes = await fetch(`${ctx.baseUrl}/api/matches/demo/ask`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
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
