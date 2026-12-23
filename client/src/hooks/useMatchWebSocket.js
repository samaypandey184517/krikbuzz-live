import { useEffect, useRef, useState } from 'react';
import api from '../services/api.js';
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
        const cycleChanged =
          Boolean(event.matchCycle) && event.matchCycle !== matchCycleRef.current;
        if (event.matchCycle) {
          matchCycleRef.current = event.matchCycle;
        }

        setStreamState((prev) => applyIncomingBallEvent(prev, event));

        if (cycleChanged || event.ball?.wicket || event.ball?.eventType !== 'ball') {
          refreshAuthoritativeMatch();
        }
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
      },
      onError: (err) => {
        if (!isActive) return;
        setWsError(err.message || 'WebSocket connection error');
      },
    });

    api
      .get(`/matches/${matchId}`)
      .then((res) => {
        if (!isActive) return;
        const fetchedMatch = res.data?.data?.match || null;
        if (fetchedMatch?.matchCycle) {
          matchCycleRef.current = fetchedMatch.matchCycle;
        }
        setMatchDoc(fetchedMatch);
        setStreamState((prev) => ({
          ...prev,
          scoreboard: fetchedMatch?.summary?.score || prev.scoreboard,
          matchStatus: fetchedMatch?.status || prev.matchStatus,
          matchCycle: fetchedMatch?.matchCycle || prev.matchCycle,
          target: fetchedMatch?.target ?? prev.target,
          result: fetchedMatch?.result ?? prev.result,
        }));
        setLoadingInitial(false);
        client.connect();
      })
      .catch((err) => {
        if (!isActive) return;
        setLoadingInitial(false);
        setWsError(
          err.response?.data?.error?.message || 'Unable to load match from backend server.'
        );
      });

    return () => {
      isActive = false;
      client.disconnect();
    };
  }, [matchId, enabled]);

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
  };
}

export default useMatchWebSocket;
