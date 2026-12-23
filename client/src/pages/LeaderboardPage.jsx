import { useCallback, useEffect, useState } from 'react';
import api, { extractApiErrorMessage } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import LeaderboardTable from '../components/predictions/LeaderboardTable.jsx';

function LeaderboardPage() {
  const { user } = useAuth();
  const [matches, setMatches] = useState([]);
  const [selectedMatchId, setSelectedMatchId] = useState('demo');
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadLeaderboard = useCallback(async (targetId = selectedMatchId) => {
    setLoading(true);
    setError('');
    try {
      const [matchesRes, lbRes] = await Promise.all([
        api.get('/matches').catch(() => null),
        api.get(`/matches/${targetId}/leaderboard`, { params: { limit: 50 } }),
      ]);

      if (matchesRes?.data?.data?.matches) {
        setMatches(matchesRes.data.data.matches);
      }
      setEntries(lbRes.data?.data?.entries || []);
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Unable to load leaderboard from backend.'));
    } finally {
      setLoading(false);
    }
  }, [selectedMatchId]);

  useEffect(() => {
    loadLeaderboard(selectedMatchId);
  }, [loadLeaderboard, selectedMatchId]);

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 sm:py-10 animate-fade-in-up">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-emerald-400">
            Predictor Rankings
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-white sm:text-3xl">
            Live Leaderboard
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Official rankings calculated from settled over predictions (10 exact / 3 close / 0 miss).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {matches.length > 1 && (
            <select
              aria-label="Select match leaderboard"
              value={selectedMatchId}
              onChange={(e) => setSelectedMatchId(e.target.value)}
              className="rounded-xl border border-slate-700 bg-navy-900 px-3 py-2 text-xs font-semibold text-slate-200 focus:border-emerald-400 focus:outline-none"
            >
              {matches.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.title}
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={() => loadLeaderboard(selectedMatchId)}
            className="rounded-xl border border-slate-700/80 bg-navy-900 px-3.5 py-2 text-xs font-semibold text-slate-300 transition hover:border-emerald-500/40 hover:text-emerald-300"
          >
            Refresh
          </button>
        </div>
      </div>

      <LeaderboardTable
        entries={entries}
        loading={loading}
        error={error}
        onRetry={() => loadLeaderboard(selectedMatchId)}
        currentUserId={user?.id}
        title={`Match Leaderboard (${selectedMatchId})`}
      />
    </main>
  );
}

export default LeaderboardPage;
