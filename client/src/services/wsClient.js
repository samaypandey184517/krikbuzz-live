import {
  WS_CONNECTION_STATES,
  buildWsUrl,
  getReconnectDelayMs,
} from '../utils/wsReplayHelper.js';

export function createMatchWsClient({
  matchId,
  initialSince = 0,
  baseUrl,
  WebSocketImpl = typeof WebSocket !== 'undefined' ? WebSocket : null,
  onStatusChange,
  onBall,
  onReplayComplete,
  onChatMessage,
  onPredictionSettled,
  onAiCommentaryUpdate,
  onError,
} = {}) {
  let socket = null;
  let reconnectTimer = null;
  let reconnectAttempt = 0;
  let lastSeq = Math.max(0, Number(initialSince) || 0);
  let manuallyClosed = false;

  function emitStatus(status) {
    onStatusChange?.({ status, attempt: reconnectAttempt, lastSeq });
  }

  function clearReconnectTimer() {
    if (reconnectTimer) {
      clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }
  }

  function detachSocketListeners(targetSocket) {
    if (!targetSocket) return;
    targetSocket.onopen = null;
    targetSocket.onmessage = null;
    targetSocket.onerror = null;
    targetSocket.onclose = null;
  }

  function scheduleReconnect() {
    if (manuallyClosed || reconnectTimer) return;

    const delayMs = getReconnectDelayMs(reconnectAttempt);
    reconnectAttempt += 1;
    emitStatus(WS_CONNECTION_STATES.RECONNECTING);

    reconnectTimer = setTimeout(() => {
      reconnectTimer = null;
      if (!manuallyClosed) {
        openSocket(true);
      }
    }, delayMs);
  }

  function openSocket(isReconnect = false) {
    if (manuallyClosed || !WebSocketImpl || !matchId) return;
    if (
      socket &&
      (socket.readyState === WebSocketImpl.CONNECTING ||
        socket.readyState === WebSocketImpl.OPEN)
    ) {
      return;
    }

    clearReconnectTimer();
    emitStatus(isReconnect ? WS_CONNECTION_STATES.RECONNECTING : WS_CONNECTION_STATES.CONNECTING);

    const url = buildWsUrl({ matchId, since: lastSeq, baseUrl });
    const nextSocket = new WebSocketImpl(url);
    socket = nextSocket;

    nextSocket.onopen = () => {
      if (manuallyClosed || socket !== nextSocket) return;
      reconnectAttempt = 0;
      emitStatus(WS_CONNECTION_STATES.CONNECTED);
    };

    nextSocket.onmessage = (messageEvent) => {
      if (manuallyClosed || socket !== nextSocket) return;

      let parsed;
      try {
        parsed = JSON.parse(String(messageEvent.data));
      } catch {
        return;
      }

      if (parsed?.type === 'ball' && typeof parsed.seq === 'number') {
        if (parsed.seq <= lastSeq) return;
        lastSeq = parsed.seq;
        onBall?.(parsed);
        return;
      }

      if (parsed?.type === 'replay_complete') {
        if (typeof parsed.latestSeq === 'number' && parsed.latestSeq > lastSeq) {
          lastSeq = parsed.latestSeq;
        }
        onReplayComplete?.(parsed);
        return;
      }

      if (parsed?.type === 'chat_message') {
        onChatMessage?.(parsed.data || parsed);
        return;
      }

      if (parsed?.type === 'prediction_settled' || parsed?.type === 'leaderboard_update') {
        onPredictionSettled?.(parsed);
        return;
      }

      if (parsed?.type === 'ai_commentary_update') {
        onAiCommentaryUpdate?.(parsed);
        return;
      }

      if (parsed?.type === 'error') {
        onError?.(parsed);
      }
    };

    nextSocket.onerror = () => {
      // Handled safely on close
    };

    nextSocket.onclose = (closeEvent) => {
      detachSocketListeners(nextSocket);
      if (socket === nextSocket) {
        socket = null;
      }

      if (manuallyClosed || closeEvent?.code === 1008) {
        emitStatus(WS_CONNECTION_STATES.DISCONNECTED);
        return;
      }

      scheduleReconnect();
    };
  }

  function connect() {
    manuallyClosed = false;
    openSocket(false);
  }

  function disconnect() {
    manuallyClosed = true;
    clearReconnectTimer();
    if (socket) {
      const current = socket;
      socket = null;
      detachSocketListeners(current);
      try {
        current.close(1000, 'Client disconnect');
      } catch {
        // ignore close errors
      }
    }
    emitStatus(WS_CONNECTION_STATES.DISCONNECTED);
  }

  return {
    connect,
    disconnect,
    setLastSeq: (seq) => {
      const next = Number(seq);
      if (Number.isFinite(next) && next > lastSeq) {
        lastSeq = next;
      }
    },
    getLastSeq: () => lastSeq,
    getStatus: () => {
      if (!socket) {
        return reconnectTimer ? WS_CONNECTION_STATES.RECONNECTING : WS_CONNECTION_STATES.DISCONNECTED;
      }
      if (socket.readyState === WebSocketImpl?.OPEN) return WS_CONNECTION_STATES.CONNECTED;
      if (socket.readyState === WebSocketImpl?.CONNECTING) return WS_CONNECTION_STATES.CONNECTING;
      return WS_CONNECTION_STATES.DISCONNECTED;
    },
  };
}

export default createMatchWsClient;
