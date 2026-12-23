import test from 'node:test';
import assert from 'node:assert/strict';
import {
  adaptMatchSummaryForUi,
  computeLockedThroughOver,
  formatBallForFeed,
  mapInningsScorecard,
} from '../src/utils/matchAdapter.js';
import createMatchWsClient from '../src/services/wsClient.js';
import { resolveApiBaseUrl } from '../src/services/api.js';
import { buildWsUrl } from '../src/utils/wsReplayHelper.js';

test('adaptMatchSummaryForUi maps backend summary cleanly without calculating scores in UI', () => {
  const adapted = adaptMatchSummaryForUi({
    id: 'demo',
    slug: 'demo',
    isDemo: true,
    title: 'India Demo XI vs Australia Demo XI',
    format: 'T20',
    totalOvers: 5,
    venue: 'Synthetic Stadium',
    status: 'live',
    latestSeq: 12,
    matchCycle: 2,
    currentInnings: 1,
    teams: {
      home: { name: 'India Demo XI', shortName: 'IND' },
      away: { name: 'Australia Demo XI', shortName: 'AUS' },
    },
    score: {
      battingTeam: 'IND',
      runs: 24,
      wickets: 1,
      overs: '2.0',
      crr: 12,
      rrr: null,
      target: null,
    },
  });

  assert.equal(adapted.id, 'demo');
  assert.equal(adapted.isDemo, true);
  assert.equal(adapted.teams.home.score, '24/1');
  assert.equal(adapted.teams.home.overs, '2.0');
  assert.equal(adapted.crr, 12);
});

test('computeLockedThroughOver locks completed and already-started overs identically to backend', () => {
  assert.equal(
    computeLockedThroughOver({
      status: 'live',
      totalOvers: 5,
      currentInnings: 1,
      innings: [{ inningsNumber: 1, legalBalls: 0, wickets: 0, currentOver: { overNumber: 0, summary: [] } }],
    }),
    0
  );

  // Even a wide in over 1 locks over 1
  assert.equal(
    computeLockedThroughOver({
      status: 'live',
      totalOvers: 5,
      currentInnings: 1,
      innings: [{ inningsNumber: 1, legalBalls: 0, wickets: 0, currentOver: { overNumber: 0, summary: ['Wd'] } }],
    }),
    1
  );

  assert.equal(
    computeLockedThroughOver({
      status: 'live',
      totalOvers: 5,
      currentInnings: 1,
      innings: [{ inningsNumber: 1, legalBalls: 8, wickets: 1 }],
    }),
    2
  );
});

test('formatBallForFeed and mapInningsScorecard map backend Ball and Innings data cleanly', () => {
  const item = formatBallForFeed({
    seq: 9,
    over: 1,
    ballNumber: 3,
    displayOver: '1.3',
    batter: 'R. Sharma (Demo)',
    bowler: 'M. Starc (Demo)',
    runs: 6,
    runsBat: 6,
    isBoundary: true,
    extrasType: 'none',
    wicket: false,
    commentary: 'SIX over deep midwicket!',
    aiCommentary: 'Monstrous hit off Starc!',
    aiStatus: 'ready',
  });

  assert.equal(item.id, 'seq-9');
  assert.equal(item.ball, '6');
  assert.equal(item.type, 'boundary');
  assert.equal(item.aiCommentary, 'Monstrous hit off Starc!');

  const card = mapInningsScorecard({
    striker: { name: 'R. Sharma' },
    nonStriker: { name: 'S. Gill' },
    currentBowler: { name: 'M. Starc' },
    battingCard: [
      { name: 'R. Sharma', runs: 18, balls: 8, fours: 2, sixes: 1, isOut: false },
      { name: 'S. Gill', runs: 4, balls: 4, fours: 0, sixes: 0, isOut: false },
    ],
    bowlingCard: [{ name: 'M. Starc', legalBalls: 8, maidens: 0, runs: 22, wickets: 0 }],
  });

  assert.equal(card.batting[0].role, 'striker');
  assert.equal(card.batting[1].role, 'non_striker');
  assert.equal(card.bowling[0].isCurrent, true);
  assert.equal(card.bowling[0].overs, '1.2');
});

test('wsClient routes chat_message, prediction_settled, and ai_commentary_update events', () => {
  const received = { chat: null, settled: null, ai: null };
  let capturedSocket = null;

  class MockSocket {
    static CONNECTING = 0;
    static OPEN = 1;
    constructor() {
      this.readyState = MockSocket.OPEN;
      capturedSocket = this;
    }
    close() {}
  }

  const client = createMatchWsClient({
    matchId: 'demo',
    WebSocketImpl: MockSocket,
    onChatMessage: (msg) => {
      received.chat = msg;
    },
    onPredictionSettled: (evt) => {
      received.settled = evt;
    },
    onAiCommentaryUpdate: (evt) => {
      received.ai = evt;
    },
  });

  client.connect();
  capturedSocket.onmessage({ data: JSON.stringify({ type: 'chat_message', data: { id: 'c1', text: 'Go IND!' } }) });
  capturedSocket.onmessage({ data: JSON.stringify({ type: 'prediction_settled', over: 1, settledCount: 2 }) });
  capturedSocket.onmessage({ data: JSON.stringify({ type: 'ai_commentary_update', seq: 4, aiCommentary: 'Cracking four!' }) });

  assert.equal(received.chat.text, 'Go IND!');
  assert.equal(received.settled.over, 1);
  assert.equal(received.ai.aiCommentary, 'Cracking four!');
  client.disconnect();
});

test('resolveApiBaseUrl and buildWsUrl normalize production origins cleanly', () => {
  assert.equal(resolveApiBaseUrl('/api'), '/api');
  assert.equal(resolveApiBaseUrl('https://krikbuzz-api.onrender.com/'), 'https://krikbuzz-api.onrender.com/api');
  assert.equal(resolveApiBaseUrl('https://krikbuzz-api.onrender.com/api/'), 'https://krikbuzz-api.onrender.com/api');

  assert.equal(
    buildWsUrl({ matchId: 'demo', since: 12, baseUrl: 'wss://krikbuzz-api.onrender.com' }),
    'wss://krikbuzz-api.onrender.com/ws?matchId=demo&since=12'
  );
  assert.equal(
    buildWsUrl({ matchId: 'demo', since: 12, baseUrl: 'wss://krikbuzz-api.onrender.com/ws' }),
    'wss://krikbuzz-api.onrender.com/ws?matchId=demo&since=12'
  );
});
