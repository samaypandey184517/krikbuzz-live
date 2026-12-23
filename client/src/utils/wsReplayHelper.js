export const WS_CONNECTION_STATES = {
  CONNECTING: 'connecting',
  CONNECTED: 'connected',
  RECONNECTING: 'reconnecting',
  DISCONNECTED: 'disconnected',
};

export function getReconnectDelayMs(
  attempt = 0,
  { baseMs = 1000, maxMs = 15000, jitterMs = 250, randomFn = Math.random } = {}
) {
  const safeAttempt = Math.max(0, Number(attempt) || 0);
  const exponential = Math.min(maxMs, baseMs * 2 ** safeAttempt);
  const jitter = jitterMs > 0 ? Math.floor(randomFn() * jitterMs) : 0;
  return Math.min(maxMs, exponential + jitter);
}

export function buildWsUrl({ matchId, since = 0, baseUrl } = {}) {
  let resolvedBase = baseUrl;

  if (!resolvedBase) {
    const envUrl =
      typeof import.meta !== 'undefined' && import.meta.env
        ? import.meta.env.VITE_WS_URL
        : '';
    if (envUrl) {
      resolvedBase = envUrl;
    } else if (typeof window !== 'undefined' && window.location) {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      resolvedBase = `${protocol}//${window.location.host}/ws`;
    } else {
      resolvedBase = 'ws://localhost:5000/ws';
    }
  }

  const url = new URL(resolvedBase);
  if (url.pathname === '/' || url.pathname === '') {
    url.pathname = '/ws';
  }
  url.searchParams.set('matchId', String(matchId));
  url.searchParams.set('since', String(Math.max(0, Number(since) || 0)));
  return url.toString();
}

export function applyIncomingBallEvent(prevState, event) {
  if (!event || event.type !== 'ball' || typeof event.seq !== 'number') {
    return prevState;
  }

  // Ignore duplicate or outdated sequence numbers (no unnecessary state change).
  if (event.seq <= prevState.lastSeq) {
    return prevState;
  }

  const incomingBall = event.ball || {
    seq: event.seq,
    matchId: event.matchId,
  };

  const existingSeqs = new Set(prevState.balls.map((b) => b.seq));
  const nextBalls = existingSeqs.has(event.seq)
    ? prevState.balls
    : [incomingBall, ...prevState.balls].slice(0, 200);

  return {
    ...prevState,
    lastSeq: event.seq,
    balls: nextBalls,
    scoreboard: event.scoreboard ?? prevState.scoreboard,
    matchStatus: event.matchStatus ?? prevState.matchStatus,
    matchCycle: event.matchCycle ?? prevState.matchCycle,
    target: event.target !== undefined ? event.target : prevState.target,
    result: event.result !== undefined ? event.result : prevState.result,
  };
}
