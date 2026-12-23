import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { extractApiErrorMessage } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { getInitials } from '../utils/matchAdapter.js';
import UserAvatar from '../components/ui/UserAvatar.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';

const HISTORY_TABS = [
  { id: 'all', label: 'All' },
  { id: 'settled', label: 'Settled' },
  { id: 'pending', label: 'Pending' },
];

function ProfilePage() {
  const { user, authLoading, isAuthenticated, logout } = useAuth();
  const [statusFilter, setStatusFilter] = useState('all');
  const [predictions, setPredictions] = useState([]);
  const [myRankEntry, setMyRankEntry] = useState(null);
  const [loadingData, setLoadingData] = useState(false);
  const [error, setError] = useState('');

  const loadProfileData = useCallback(async () => {
    if (!isAuthenticated || !user) return;
    setLoadingData(true);
    setError('');
    try {
      const [predRes, lbRes] = await Promise.all([
        api.get('/matches/demo/predictions/me'),
        api.get('/matches/demo/leaderboard', { params: { limit: 100 } }),
      ]);
      setPredictions(predRes.data?.data?.predictions || []);
      const entries = lbRes.data?.data?.entries || [];
      setMyRankEntry(entries.find((e) => String(e.userId) === String(user.id)) || null);
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Unable to load your profile activity.'));
    } finally {
      setLoadingData(false);
    }
  }, [isAuthenticated, user]);

  useEffect(() => {
    loadProfileData();
  }, [loadProfileData]);

  const filteredHistory = useMemo(() => {
    if (statusFilter === 'all') return predictions;
    return predictions.filter((item) => item.status === statusFilter);
  }, [predictions, statusFilter]);

  if (authLoading) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
        <div className="rounded-2xl border border-slate-800 bg-navy-850 p-8 text-center text-sm text-slate-300">
          Verifying your session...
        </div>
      </main>
    );
  }

  if (!isAuthenticated || !user) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <EmptyState
          title="Sign in to view your profile"
          description="Track your real prediction points, accuracy, leaderboard rank, and past over calls."
          actionLabel="Go to Login"
          actionTo="/login"
        />
      </main>
    );
  }

  const totalPoints = myRankEntry?.totalPoints ?? user.stats?.totalPoints ?? 0;
  const correctCount = myRankEntry?.correctPredictions ?? user.stats?.exactPredictions ?? 0;
  const totalCount = myRankEntry?.predictionsCount ?? predictions.length;
  const accuracy = myRankEntry?.accuracyPercent ?? (totalCount ? Math.round((correctCount / totalCount) * 100) : 0);

  const statCards = [
    { label: 'Total Points', value: totalPoints, accent: 'text-emerald-300' },
    { label: 'Demo Match Rank', value: myRankEntry ? `#${myRankEntry.rank}` : '—', accent: 'text-amber-300' },
    { label: 'Correct Calls', value: `${correctCount}/${totalCount}`, accent: 'text-sky-300' },
    { label: 'Accuracy', value: `${accuracy}%`, accent: 'text-white' },
    { label: 'Account Role', value: user.role?.toUpperCase() || 'FAN', accent: 'text-emerald-300' },
  ];

  return (
    <main className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 sm:py-10 animate-fade-in-up">
      {/* Profile Header Card */}
      <section className="flex flex-col justify-between gap-6 rounded-2xl border border-emerald-500/20 bg-gradient-to-br from-pitch-900/80 via-navy-850 to-navy-950 p-6 shadow-glow sm:flex-row sm:items-center sm:p-8">
        <div className="flex items-center gap-4">
          <UserAvatar initials={getInitials(user.name)} size="lg" />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-extrabold text-white sm:text-3xl">{user.name}</h1>
              <span className="rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                {user.role}
              </span>
            </div>
            <p className="mt-1 text-sm text-slate-300">{user.email}</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            to="/leaderboard"
            className="rounded-xl border border-slate-700 bg-navy-900 px-4 py-2.5 text-xs font-semibold text-slate-200 transition hover:border-emerald-500/40 hover:text-emerald-300 sm:text-sm"
          >
            View Leaderboard
          </Link>
          <Link
            to="/matches/demo"
            className="rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-bold text-navy-950 transition hover:bg-emerald-400 sm:text-sm"
          >
            Open Live Match
          </Link>
          <button
            type="button"
            onClick={logout}
            className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/20 sm:text-sm"
          >
            Logout
          </button>
        </div>
      </section>

      {/* Stats Grid */}
      <section aria-label="Prediction statistics" className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {statCards.map((card) => (
          <div
            key={card.label}
            className="rounded-2xl border border-slate-800/90 bg-navy-850/90 p-4 shadow-card"
          >
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              {card.label}
            </p>
            <p className={`mt-2 text-2xl font-black tabular-nums ${card.accent}`}>{card.value}</p>
          </div>
        ))}
      </section>

      {/* Prediction History */}
      <section
        aria-labelledby="profile-history-heading"
        className="space-y-4 rounded-2xl border border-slate-800/90 bg-navy-850/90 p-5 shadow-card sm:p-6"
      >
        <div className="flex flex-col gap-3 border-b border-slate-800/80 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-emerald-400">
              Activity Log
            </p>
            <h2 id="profile-history-heading" className="mt-1 text-lg font-bold text-white sm:text-xl">
              My Prediction History
            </h2>
          </div>

          <div className="flex items-center gap-2" role="tablist" aria-label="Prediction status filter">
            {HISTORY_TABS.map((tab) => {
              const active = statusFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setStatusFilter(tab.id)}
                  className={`rounded-xl border px-3.5 py-1.5 text-xs font-bold transition ${
                    active
                      ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300'
                      : 'border-slate-800 bg-navy-900/75 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {loadingData ? (
          <p className="py-6 text-center text-sm text-slate-400">Loading your predictions...</p>
        ) : error ? (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-xs text-rose-200">
            <span>{error}</span>
            <button
              type="button"
              onClick={loadProfileData}
              className="rounded-lg border border-rose-400/50 bg-navy-900 px-3 py-1 font-bold"
            >
              Retry
            </button>
          </div>
        ) : filteredHistory.length === 0 ? (
          <EmptyState
            title="No predictions in this view"
            description="Head to a live match and predict an upcoming over bucket (0-5, 6-10, or 11+) to start scoring!"
            actionLabel="Go to Live Match"
            actionTo="/matches/demo"
          />
        ) : (
          <div className="space-y-3">
            {filteredHistory.map((item) => (
              <div
                key={item.id || `${item.matchCycle}-${item.innings}-${item.over}`}
                className="flex flex-col justify-between gap-3 rounded-xl border border-slate-800/80 bg-navy-900/75 p-4 sm:flex-row sm:items-center"
              >
                <div className="space-y-1">
                  <p className="text-sm font-bold text-white">
                    Match: {item.matchId} • Cycle #{item.matchCycle || 1} • Inn {item.innings}, Over {item.over}
                  </p>
                  <p className="text-xs text-slate-300">
                    Picked bucket: <strong className="text-emerald-300">{item.bucket}</strong>
                    {item.status === 'settled' && (
                      <>
                        {' '}
                        • Actual: <strong>{item.actualRuns} runs</strong> ({item.actualBucket})
                      </>
                    )}
                  </p>
                </div>

                <div className="flex items-center gap-3 self-start sm:self-center">
                  <span
                    className={`rounded-lg border px-2.5 py-1 text-xs font-bold ${
                      item.status === 'settled'
                        ? item.pointsAwarded > 0
                          ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                          : 'border-slate-700 bg-navy-950 text-slate-400'
                        : 'border-amber-500/40 bg-amber-500/10 text-amber-200'
                    }`}
                  >
                    {item.status === 'settled' ? `+${item.pointsAwarded} pts` : 'Pending'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

export default ProfilePage;
