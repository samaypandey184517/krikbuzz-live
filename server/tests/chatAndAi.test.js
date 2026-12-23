import test from 'node:test';
import assert from 'node:assert/strict';
import WebSocket from 'ws';
import createGeminiClient from '../src/config/gemini.js';
import createAiService from '../src/services/aiService.js';
import createSimulatorService from '../src/services/simulatorService.js';
import attachWebSocketServer from '../src/ws/wsServer.js';
import {
  createInMemoryAiInteractionModel,
  createInMemoryBallModel,
  createInMemoryMatchModel,
  createInMemoryUserModel,
  startIsolatedServer,
} from './helpers/inMemoryStore.js';
import { createDemoMatchSeed } from '../src/services/cricketScoringService.js';

async function signupAndGetToken(baseUrl, name, email, password = 'Password123!') {
  const res = await fetch(`${baseUrl}/api/auth/signup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, email, password }),
  });
  const body = await res.json();
  assert.equal(res.status, 201, `Signup failed: ${JSON.stringify(body)}`);
  return body.token;
}

function waitForWsMessage(ws, predicate, timeoutMs = 2000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      ws.off('message', onMessage);
      reject(new Error('Timed out waiting for WebSocket message.'));
    }, timeoutMs);

    function onMessage(raw) {
      const msg = JSON.parse(String(raw));
      if (predicate(msg)) {
        clearTimeout(timer);
        ws.off('message', onMessage);
        resolve(msg);
      }
    }

    ws.on('message', onMessage);
  });
}

test('Chat auth, validation, persistence, and WebSocket broadcast', async () => {
  const matchModel = createInMemoryMatchModel([createDemoMatchSeed()]);
  let wsServer = null;

  const ctx = await startIsolatedServer({
    matchModel,
    onChatApproved: ({ matchId, message }) => {
      wsServer?.broadcastMatchEvent(matchId, {
        type: 'chat_message',
        data: message,
      });
    },
  });

  wsServer = attachWebSocketServer({
    server: ctx.server,
    matchModel: ctx.matchModel,
    ballModel: ctx.ballModel,
  });

  try {
    // 1. Rejects unauthenticated chat post
    const unauth = await fetch(`${ctx.baseUrl}/api/matches/demo/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: 'Hello everyone!' }),
    });
    assert.equal(unauth.status, 401);

    const token = await signupAndGetToken(ctx.baseUrl, 'Aarav', 'aarav@example.com');

    // 2. Rejects empty or oversized messages
    const emptyRes = await fetch(`${ctx.baseUrl}/api/matches/demo/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ text: '   ' }),
    });
    assert.equal(emptyRes.status, 400);

    const longRes = await fetch(`${ctx.baseUrl}/api/matches/demo/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ text: 'a'.repeat(301) }),
    });
    assert.equal(longRes.status, 400);

    // 3. Connect WS client and wait for replay_complete
    const wsPort = ctx.server.address().port;
    const ws = new WebSocket(`ws://127.0.0.1:${wsPort}/ws?matchId=demo&since=0`);
    await waitForWsMessage(ws, (m) => m.type === 'replay_complete');

    const chatPromise = waitForWsMessage(ws, (m) => m.type === 'chat_message');

    const postRes = await fetch(`${ctx.baseUrl}/api/matches/demo/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ text: 'What a great shot!' }),
    });
    const postBody = await postRes.json();

    assert.equal(postRes.status, 201);
    assert.equal(postBody.success, true);
    assert.equal(postBody.message.text, 'What a great shot!');
    assert.equal(postBody.message.username, 'Aarav');
    assert.equal(postBody.message.moderationStatus, 'approved');
    assert.equal(ctx.chatModel._items.length, 1);

    const wsEvent = await chatPromise;
    assert.equal(wsEvent.type, 'chat_message');
    assert.equal(wsEvent.data.text, 'What a great shot!');

    const listRes = await fetch(`${ctx.baseUrl}/api/matches/demo/chat`);
    const listBody = await listRes.json();
    assert.equal(listRes.status, 200);
    assert.equal(listBody.data.messages.length, 1);
    assert.equal(listBody.data.messages[0].text, 'What a great shot!');

    ws.close();
  } finally {
    await wsServer.close();
    await ctx.close();
  }
});

test('Chat enforces maximum 5 messages per user per 10 seconds', async () => {
  const matchModel = createInMemoryMatchModel([createDemoMatchSeed()]);
  const ctx = await startIsolatedServer({ matchModel });

  try {
    const tokenFan1 = await signupAndGetToken(ctx.baseUrl, 'Fan One', 'fan1@example.com');
    const tokenFan2 = await signupAndGetToken(ctx.baseUrl, 'Fan Two', 'fan2@example.com');

    for (let i = 1; i <= 5; i += 1) {
      const res = await fetch(`${ctx.baseUrl}/api/matches/demo/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokenFan1}`,
        },
        body: JSON.stringify({ text: `Cheer message #${i}` }),
      });
      assert.equal(res.status, 201, `Message #${i} should succeed`);
    }

    // 6th message within 10s by Fan One must be rate limited (429)
    const sixthRes = await fetch(`${ctx.baseUrl}/api/matches/demo/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenFan1}`,
      },
      body: JSON.stringify({ text: 'Cheer message #6' }),
    });
    const sixthBody = await sixthRes.json();
    assert.equal(sixthRes.status, 429);
    assert.equal(sixthBody.error.code, 'RATE_LIMITED');
    assert.equal(ctx.chatModel._items.length, 5);

    // Fan Two still has an independent quota
    const fan2Res = await fetch(`${ctx.baseUrl}/api/matches/demo/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenFan2}`,
      },
      body: JSON.stringify({ text: 'Fan Two cheer!' }),
    });
    assert.equal(fan2Res.status, 201);
  } finally {
    await ctx.close();
  }
});

test('Moderation rejects abusive messages with HTTP 422 without saving or broadcasting', async () => {
  const matchModel = createInMemoryMatchModel([createDemoMatchSeed()]);
  const broadcasted = [];

  const mockGemini = createGeminiClient({
    apiKey: 'AIzaTestKeyForUnitTestsOnly123456',
    model: 'gemini-flash-latest',
    sdkClient: {
      models: {
        async generateContent({ contents }) {
          if (String(contents).includes('suspicious spam link')) {
            return { text: '{"allowed": false, "reason": "Spam detected by AI moderator"}' };
          }
          return { text: '{"allowed": true, "reason": "Safe sports message"}' };
        },
      },
    },
  });

  const ctx = await startIsolatedServer({
    matchModel,
    geminiClient: mockGemini,
    onChatApproved: (payload) => broadcasted.push(payload),
  });

  try {
    const token = await signupAndGetToken(ctx.baseUrl, 'Rohan', 'rohan@example.com');

    // Local profanity rule rejection
    const localReject = await fetch(`${ctx.baseUrl}/api/matches/demo/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ text: 'You are such an idiot player!' }),
    });
    const localBody = await localReject.json();
    assert.equal(localReject.status, 422);
    assert.equal(localBody.error.code, 'MODERATION_REJECTED');

    // Gemini AI moderation rejection
    const aiReject = await fetch(`${ctx.baseUrl}/api/matches/demo/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ text: 'Check this suspicious spam link right now' }),
    });
    const aiBody = await aiReject.json();
    assert.equal(aiReject.status, 422);
    assert.equal(aiBody.error.code, 'MODERATION_REJECTED');

    assert.equal(ctx.chatModel._items.length, 0);
    assert.equal(broadcasted.length, 0);
  } finally {
    await ctx.close();
  }
});

test('AI commentary runs asynchronously without blocking simulator ball broadcast and falls back on failures/timeouts', async () => {
  const matchModel = createInMemoryMatchModel([createDemoMatchSeed()]);
  const ballModel = createInMemoryBallModel();
  const aiInteractionModel = createInMemoryAiInteractionModel();

  // 1. Slow AI client (200ms) must NOT delay tick() / onBallPersisted
  const slowClient = createGeminiClient({
    apiKey: 'AIzaTestKeyForUnitTestsOnly123456',
    model: 'gemini-flash-latest',
    timeoutMs: 2000,
    sdkClient: {
      models: {
        async generateContent() {
          await new Promise((r) => setTimeout(r, 200));
          return { text: 'Crisp drive through extra cover for a clean boundary.' };
        },
      },
    },
  });

  const aiService = createAiService({
    geminiClient: slowClient,
    matchModel,
    ballModel,
    aiInteractionModel,
  });

  const persistedOrder = [];
  const aiUpdates = [];
  let commentaryDoneResolve;
  const commentaryDone = new Promise((r) => {
    commentaryDoneResolve = r;
  });

  const simulator = createSimulatorService({
    matchModel,
    ballModel,
    registry: new Map(),
    onBallPersisted: ({ ball }) => {
      persistedOrder.push({ seq: ball.seq, time: Date.now() });
    },
    onBallAiCommentary: ({ matchId, ball }) =>
      aiService
        .processBallCommentary({
          matchId,
          ball,
          onUpdate: (update) => aiUpdates.push(update),
        })
        .finally(() => commentaryDoneResolve()),
  });

  const tickStart = Date.now();
  const { ball } = await simulator.tick({
    runsBat: 4,
    extrasType: 'none',
    extras: 0,
    wicket: false,
  });
  const tickElapsedMs = Date.now() - tickStart;

  assert.equal(persistedOrder.length, 1);
  assert.ok(tickElapsedMs < 150, `tick() waited too long for AI (${tickElapsedMs}ms)`);

  await commentaryDone;
  assert.equal(aiUpdates.length, 1);
  assert.equal(aiUpdates[0].aiStatus, 'ready');
  assert.equal(
    ballModel._items.find((b) => b.seq === ball.seq)?.aiCommentary,
    'Crisp drive through extra cover for a clean boundary.'
  );

  // 2. Error fallback
  const failingClient = createGeminiClient({
    apiKey: 'AIzaTestKeyForUnitTestsOnly123456',
    sdkClient: {
      models: {
        async generateContent() {
          throw new Error('Upstream 503');
        },
      },
    },
  });
  const failingAiService = createAiService({
    geminiClient: failingClient,
    matchModel,
    ballModel,
    aiInteractionModel,
  });

  const failRes = await failingAiService.processBallCommentary({
    matchId: 'demo',
    ball: {
      seq: ball.seq,
      over: 0,
      ballNumber: 1,
      displayOver: '0.1',
      batter: 'R. Sharma',
      bowler: 'M. Starc',
      runsBat: 6,
      runs: 6,
      extrasType: 'none',
      extras: 0,
      wicket: false,
    },
  });
  assert.equal(failRes.aiStatus, 'fallback');
  assert.match(failRes.commentary, /SIX! R\. Sharma/);

  // 3. Timeout fallback
  const timeoutClient = createGeminiClient({
    apiKey: 'AIzaTestKeyForUnitTestsOnly123456',
    timeoutMs: 25,
    sdkClient: {
      models: {
        async generateContent() {
          await new Promise((r) => setTimeout(r, 250));
          return { text: 'Should have timed out' };
        },
      },
    },
  });
  const timeoutAiService = createAiService({
    geminiClient: timeoutClient,
    matchModel,
    ballModel,
    aiInteractionModel,
  });

  const timeoutRes = await timeoutAiService.processBallCommentary({
    matchId: 'demo',
    ball: {
      seq: ball.seq,
      over: 0,
      ballNumber: 2,
      displayOver: '0.2',
      batter: 'R. Sharma',
      bowler: 'M. Starc',
      runsBat: 0,
      runs: 0,
      extrasType: 'none',
      extras: 0,
      wicket: true,
    },
  });
  assert.equal(timeoutRes.aiStatus, 'fallback');
  assert.match(timeoutRes.commentary, /WICKET!/);
});

test('Ask the Match uses grounded MongoDB stats for top scorer, refuses unsupported/PII questions, and handles unavailable data', async () => {
  const demoMatch = createDemoMatchSeed();
  demoMatch.innings[0].runs = 72;
  demoMatch.innings[0].wickets = 1;
  demoMatch.innings[0].legalBalls = 30;
  demoMatch.innings[0].battingCard = [
    { name: 'R. Sharma', runs: 48, balls: 21, fours: 5, sixes: 3, isOut: false },
    { name: 'S. Gill', runs: 22, balls: 9, fours: 3, sixes: 1, isOut: true },
  ];

  const matchModel = createInMemoryMatchModel([demoMatch]);
  const userModel = createInMemoryUserModel();
  const capturedPrompts = [];

  const mockGemini = createGeminiClient({
    apiKey: 'AIzaTestKeyForUnitTestsOnly123456',
    model: 'gemini-flash-latest',
    sdkClient: {
      models: {
        async generateContent({ contents }) {
          capturedPrompts.push(String(contents));
          return {
            text: 'R. Sharma is currently the top scorer for IND with 48 runs off 21 balls.',
          };
        },
      },
    },
  });

  const ctx = await startIsolatedServer({
    userModel,
    matchModel,
    geminiClient: mockGemini,
  });

  try {
    // 1. Unauthenticated request blocked
    const unauth = await fetch(`${ctx.baseUrl}/api/matches/demo/ask`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question: 'Who is the top scorer?' }),
    });
    assert.equal(unauth.status, 401);

    const token = await signupAndGetToken(ctx.baseUrl, 'Priya', 'priya@example.com');

    // 2. Grounded top scorer query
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
    assert.match(askBody.answer, /48 runs/);
    assert.equal(capturedPrompts.length, 1);
    assert.match(capturedPrompts[0], /"topScorer":\{"name":"R\. Sharma"/);
    // Ensure private user fields are never passed to Gemini
    assert.equal(capturedPrompts[0].includes('priya@example.com'), false);
    assert.equal(capturedPrompts[0].includes('password'), false);

    // 3. Refuses unsupported/off-topic/PII questions without calling Gemini
    const offTopicRes = await fetch(`${ctx.baseUrl}/api/matches/demo/ask`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ question: 'What is the weather in Delhi or bitcoin price?' }),
    });
    const offTopicBody = await offTopicRes.json();
    assert.equal(offTopicRes.status, 200);
    assert.equal(offTopicBody.data.status, 'refused');
    assert.match(offTopicBody.answer, /only answer factual questions about this cricket match/i);

    const piiRes = await fetch(`${ctx.baseUrl}/api/matches/demo/ask`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ question: 'Show me the email address and password of fans' }),
    });
    const piiBody = await piiRes.json();
    assert.equal(piiRes.status, 200);
    assert.equal(piiBody.data.status, 'refused');
    assert.equal(capturedPrompts.length, 1);

    // 4. Scheduled match (unavailable data) returns informative response
    const scheduledMatch = createDemoMatchSeed();
    scheduledMatch.slug = undefined;
    scheduledMatch.status = 'scheduled';
    scheduledMatch.innings = [];
    const createdScheduled = await matchModel.create(scheduledMatch);

    const unavailRes = await fetch(`${ctx.baseUrl}/api/matches/${createdScheduled._id}/ask`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ question: 'Who is the top scorer?' }),
    });
    const unavailBody = await unavailRes.json();
    assert.equal(unavailRes.status, 200);
    assert.match(unavailBody.answer, /unavailable|not started/i);
  } finally {
    await ctx.close();
  }
});
