import { useCallback, useEffect, useState } from 'react';
import api, { extractApiErrorMessage } from '../services/api.js';
import useMatchWebSocket from '../hooks/useMatchWebSocket.js';
import FanChatPanel from '../components/chat/FanChatPanel.jsx';
import AskMatchPanel from '../components/ai/AskMatchPanel.jsx';
import ConnectionBadge from '../components/ui/ConnectionBadge.jsx';

function CommunityPage() {
  const [matches, setMatches] = useState([]);
  const [selectedMatchId, setSelectedMatchId] = useState('demo');
  const [loadingMatches, setLoadingMatches] = useState(true);
  const [loadError, setLoadError] = useState('');

  const loadMatches = useCallback(async () => {
    setLoadingMatches(true);
    setLoadError('');
    try {
      const res = await api.get('/matches');
      const list = res.data?.data?.matches || [];
      setMatches(list);
      const preferred = list.find((m) => m.id === 'demo') || list[0];
      if (preferred) {
        setSelectedMatchId(preferred.id);
      }
    } catch (err) {
      setLoadError(extractApiErrorMessage(err, 'Unable to load active matches.'));
    } finally {
      setLoadingMatches(false);
    }
  }, []);

  useEffect(() => {
    loadMatches();
  }, [loadMatches]);

  const activeMatch = matches.find((m) => m.id === selectedMatchId) || null;
  const { connectionStatus, reconnectAttempt, lastSeq, latestChatEvent } = useMatchWebSocket({
    matchId: selectedMatchId,
    enabled: Boolean(selectedMatchId),
  });

  if (loadingMatches && !matches.length) {
    return (
      <main className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="rounded-2xl border border-slate-800 bg-navy-850 p-10 text-center text-sm text-slate-300">
          Loading match community room...
        </div>
      </main>
    );
  }

  if (loadError && !matches.length) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
        <div className="space-y-4 rounded-2xl border border-rose-500/40 bg-rose-500/10 p-8 text-center">
          <p className="text-sm text-rose-200">{loadError}</p>
          <button
            type="button"
            onClick={loadMatches}
            className="rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-navy-950"
          >
            Retry
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 sm:py-10 animate-fade-in-up">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-emerald-400">
            Live Match Community
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-white sm:text-3xl">
            Fan Chat &amp; Match AI Assistant
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Connected to:{' '}
            <strong className="text-slate-200">{activeMatch?.title || selectedMatchId}</strong>
          </p>
        </div>

        <ConnectionBadge
          status={connectionStatus}
          attempt={reconnectAttempt}
          lastSeq={lastSeq}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
        <FanChatPanel
          matchId={selectedMatchId}
          matchTitle={activeMatch?.title}
          incomingMessage={latestChatEvent}
        />
        <AskMatchPanel matchId={selectedMatchId} matchTitle={activeMatch?.title} />
      </div>
    </main>
  );
}

export default CommunityPage;
