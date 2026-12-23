import test from 'node:test';
import assert from 'node:assert/strict';
import {
  WS_CONNECTION_STATES,
  applyIncomingBallEvent,
  buildWsUrl,
  getReconnectDelayMs,
} from '../src/utils/wsReplayHelper.js';
import createMatchWsClient from '../src/services/wsClient.js';

test('getReconnectDelayMs grows exponentially and caps at maxMs', () => {
  assert.equal(getReconnectDelayMs(0, { baseMs: 1000, maxMs: 15000, jitterMs: 0 }), 1000);
  assert.equal(getReconnectDelayMs(1, { baseMs: 1000, maxMs: 15000, jitterMs: 0 }), 2000);
  assert.equal(getReconnectDelayMs(2, { baseMs: 1000, maxMs: 15000, jitterMs: 0 }), 4000);
  assert.equal(getReconnectDelayMs(5, { baseMs: 1000, maxMs: 15000, jitterMs: 0 }), 15000);
});

test('buildWsUrl sets matchId and since query params', () => {
  const url = buildWsUrl({
    matchId: 'demo',
    since: 42,
    baseUrl: 'ws://localhost:5000/ws',
  });
  assert.equal(url, 'ws://localhost:5000/ws?matchId=demo&since=42');
});

test('applyIncomingBallEvent enforces monotonic seq and ignores duplicate/outdated balls', () => {
  let state = { lastSeq: 0, balls: [], scoreboard: null, matchStatus: null };

  state = applyIncomingBallEvent(state, {
    type: 'ball',
    seq: 1,
    matchId: 'demo',
    ball: { seq: 1, runs: 4 },
    scoreboard: { runs: 4, wickets: 0, overs: '0.1', crr: 24 },
    matchStatus: 'live',
  });
  assert.equal(state.lastSeq, 1);
  assert.equal(state.balls.length, 1);

  // Duplicate seq=1 returns exact same state reference
  const afterDup = applyIncomingBallEvent(state, {
    type: 'ball',
    seq: 1,
    matchId: 'demo',
    ball: { seq: 1, runs: 4 },
  });
  assert.equal(afterDup, state);

  // Outdated seq=0 ignored
  const afterOld = applyIncomingBallEvent(state, {
    type: 'ball',
    seq: 0,
    matchId: 'demo',
    ball: { seq: 0, runs: 0 },
  });
  assert.equal(afterOld, state);
});

test('createMatchWsClient tracks lastSeq, reconnects with since=lastSeq, and stops cleanly on disconnect()', async () => {
  const createdUrls = [];
  const sockets = [];

  class FakeWebSocket {
    static CONNECTING = 0;
    static OPEN = 1;
    static CLOSED = 3;

    constructor(url) {
      this.url = url;
      this.readyState = FakeWebSocket.CONNECTING;
      createdUrls.push(url);
      sockets.push(this);
    }

    triggerOpen() {
      this.readyState = FakeWebSocket.OPEN;
      this.onopen?.();
    }

    triggerMessage(obj) {
      this.onmessage?.({ data: JSON.stringify(obj) });
    }

    triggerDrop() {
      this.readyState = FakeWebSocket.CLOSED;
      this.onclose?.({ code: 1006 });
    }

    close(code = 1000) {
      this.readyState = FakeWebSocket.CLOSED;
      this.onclose?.({ code });
    }
  }

  const statuses = [];
  const receivedBalls = [];

  const client = createMatchWsClient({
    matchId: 'demo',
    initialSince: 0,
    baseUrl: 'ws://localhost:5000/ws',
    WebSocketImpl: FakeWebSocket,
    onStatusChange: ({ status }) => statuses.push(status),
    onBall: (ballEvent) => receivedBalls.push(ballEvent.seq),
  });

  client.connect();
  assert.equal(createdUrls[0], 'ws://localhost:5000/ws?matchId=demo&since=0');

  sockets[0].triggerOpen();
  sockets[0].triggerMessage({ type: 'ball', seq: 1, matchId: 'demo' });
  sockets[0].triggerMessage({ type: 'ball', seq: 1, matchId: 'demo' }); // duplicate ignored
  sockets[0].triggerMessage({ type: 'ball', seq: 2, matchId: 'demo' });
  assert.deepEqual(receivedBalls, [1, 2]);
  assert.equal(client.getLastSeq(), 2);

  // Unexpected drop -> schedules reconnect with since=2
  sockets[0].triggerDrop();
  assert.equal(statuses.at(-1), WS_CONNECTION_STATES.RECONNECTING);

  await new Promise((r) => setTimeout(r, 1300));
  assert.equal(createdUrls.length, 2);
  assert.equal(createdUrls[1], 'ws://localhost:5000/ws?matchId=demo&since=2');

  sockets[1].triggerOpen();
  assert.equal(statuses.at(-1), WS_CONNECTION_STATES.CONNECTED);

  // Manual disconnect stops without further reconnects
  client.disconnect();
  assert.equal(statuses.at(-1), WS_CONNECTION_STATES.DISCONNECTED);
});
