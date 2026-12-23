import { useCallback, useEffect, useRef, useState } from 'react';
import api, { extractApiErrorMessage } from '../services/api.js';
import createMatchWsClient from '../services/wsClient.js';
import {
  WS_CONNECTION_STATES,
  applyIncomingBallEvent,
} from '../utils/wsReplayHelper.js';

export function useMatchWebSocket({ matchId, enabled = true } = {}) {
  const [connectionStatus, setConnectionStatus] = useState(WS_CONNECTION_STATES.DISCONNECTED);
  const [reconnectAttempt, setReconnectAttempt] = useState(0);
  const [matchDoc, setMatchDoc] = useState(null);
  const [loadingInitial, setLoadingInitial] = useState(Boolean(enabled));
  const [wsError, setWsError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [latestChatEvent, setLatestChatEvent] = useState(null);
  const [latestSettlementEvent, setLatestSettlementEvent] = useState(null);

  const matchCycleRef = useRef(1);

  const [streamState, setStreamState] = useState({
    lastSeq: 0,
    balls: [],
    scoreboard: null,
    matchStatus: null,
    matchCycle: 1,
    target: null,
    result: null,
  });

  const retry = useCallback(() => {
    setReloadKey((k) => k + 1);
  }, []);

  useEffect(() => {
    if (!enabled || !matchId) {
      setConnectionStatus(WS_CONNECTION_STATES.DISCONNECTED);
      setLoadingInitial(false);
      return undefined;
    }

    let isActive = true;
    matchCycleRef.current = 1;
    setLoadingInitial(true);
    setWsError('');
    setLatestChatEvent(null);
    setLatestSettlementEvent(null);
    setStreamState({
      lastSeq: 0,
      balls: [],
      scoreboard: null,
      matchStatus: null,
      matchCycle: 1,
      target: null,
      result: null,
    });

    function refreshAuthoritativeMatch() {
      api
        .get(`/matches/${matchId}`)
        .then((res) => {
          if (isActive && res.data?.data?.match) {
            setMatchDoc(res.data.data.match);
          }
        })
        .catch(() => {});
    }

    const client = createMatchWsClient({
      matchId,
      initialSince: 0,
      onStatusChange: ({ status, attempt }) => {
        if (!isActive) return;
        setConnectionStatus(status);
        setReconnectAttempt(attempt);
      },
      onBall: (event) => {
        if (!isActive) return;
        if (event.matchCycle) {
          matchCycleRef.current = event.matchCycle;
        }

        setStreamState((prev) => applyIncomingBallEvent(prev, event));
        refreshAuthoritativeMatch();
      },
      onAiCommentaryUpdate: (update) => {
        if (!isActive || typeof update?.seq !== 'number') return;
        setStreamState((prev) => ({
          ...prev,
          balls: prev.balls.map((b) =>
            b.seq === update.seq
              ? {
                  ...b,
                  aiCommentary: update.aiCommentary,
                  aiStatus: update.aiStatus || 'ready',
                }
              : b
          ),
        }));
      },
      onChatMessage: (message) => {
        if (!isActive || !message) return;
        setLatestChatEvent({ ...message, receivedAt: Date.now() });
      },
      onPredictionSettled: (settlement) => {
        if (!isActive || !settlement) return;
        setLatestSettlementEvent({ ...settlement, receivedAt: Date.now() });
        refreshAuthoritativeMatch();
      },
      onReplayComplete: (summaryEvent) => {
        if (!isActive) return;
        if (summaryEvent.matchCycle) {
          matchCycleRef.current = summaryEvent.matchCycle;
        }
        setStreamState((prev) => ({
          ...prev,
          lastSeq: Math.max(prev.lastSeq, summaryEvent.latestSeq || 0),
          scoreboard: summaryEvent.scoreboard ?? prev.scoreboard,
          matchStatus: summaryEvent.matchStatus ?? prev.matchStatus,
          matchCycle: summaryEvent.matchCycle ?? prev.matchCycle,
          target: summaryEvent.target !== undefined ? summaryEvent.target : prev.target,
          result: summaryEvent.result !== undefined ? summaryEvent.result : prev.result,
        }));
        refreshAuthoritativeMatch();
      },
      onError: (err) => {
        if (!isActive) return;
        setWsError(err.message || 'WebSocket connection error');
      },
    });

    async function bootstrap() {
      try {
        const matchRes = await api.get(`/matches/${matchId}`);
        if (!isActive) return;

        const fetchedMatch = matchRes.data?.data?.match || null;
        if (fetchedMatch?.matchCycle) {
          matchCycleRef.current = fetchedMatch.matchCycle;
        }

        const initialSince = Math.max(0, (fetchedMatch?.latestSeq || 0) - 60);
        const ballsRes = await api.get(`/matches/${matchId}/balls`, {
          params: { since: initialSince, limit: 100 },
        });
        if (!isActive) return;

        const initialBallsAsc = ballsRes.data?.data?.balls || [];
        const initialBallsDesc = [...initialBallsAsc].reverse();
        const highestFetchedSeq = initialBallsAsc.length
          ? initialBallsAsc[initialBallsAsc.length - 1].seq
          : initialSince;
        const resolvedSeq = highestFetchedSeq;

        client.setLastSeq(resolvedSeq);
        setMatchDoc(fetchedMatch);
        setStreamState({
          lastSeq: resolvedSeq,
          balls: initialBallsDesc,
          scoreboard: fetchedMatch?.summary?.score || null,
          matchStatus: fetchedMatch?.status || null,
          matchCycle: fetchedMatch?.matchCycle || 1,
          target: fetchedMatch?.target ?? null,
          result: fetchedMatch?.result ?? null,
        });
        setLoadingInitial(false);
        client.connect();
      } catch (err) {
        if (!isActive) return;
        setLoadingInitial(false);
        setWsError(
          extractApiErrorMessage(err, 'Unable to load match from backend server.')
        );
      }
    }

    bootstrap();

    return () => {
      isActive = false;
      client.disconnect();
    };
  }, [matchId, enabled, reloadKey]);

  return {
    connectionStatus,
    reconnectAttempt,
    matchDoc,
    loadingInitial,
    wsError,
    lastSeq: streamState.lastSeq,
    balls: streamState.balls,
    scoreboard: streamState.scoreboard,
    matchStatus: streamState.matchStatus || matchDoc?.status || 'live',
    matchCycle: streamState.matchCycle,
    target: streamState.target,
    result: streamState.result,
    latestChatEvent,
    latestSettlementEvent,
    retry,
  };
}

export default useMatchWebSocket;
