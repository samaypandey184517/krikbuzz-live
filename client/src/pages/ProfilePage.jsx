import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { MOCK_USER_PROFILE } from '../data/mockProfileAdmin.js';
import UserAvatar from '../components/ui/UserAvatar.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';

const HISTORY_TABS = [
  { id: 'all', label: 'All' },
  { id: 'settled', label: 'Settled' },
  { id: 'pending', label: 'Pending' },
];

function ProfilePage() {
  const [statusFilter, setStatusFilter] = useState('all');
  const profile = MOCK_USER_PROFILE;

  const accuracy = profile.stats.predictionsCount
    ? Math.round((profile.stats.exactPredictions / profile.stats.predictionsCount) * 100)
    : 0;

  const filteredHistory = useMemo(() => {
    if (statusFilter === 'all') return profile.predictionHistory;
    return profile.predictionHistory.filter((item) => item.status === statusFilter);
  }, [profile.predictionHistory, statusFilter]);

  const statCards = [
    { label: 'Total Points', value: profile.stats.totalPoints, accent: 'text-emerald-300' },
    { label: 'Global Rank', value: `#${profile.stats.globalRank}`, accent: 'text-amber-300' },
    {
      label: 'Correct Calls',
      value: `${profile.stats.exactPredictions}/${profile.stats.predictionsCount}`,
      accent: 'text-sky-300',
    },
    { label: 'Accuracy', value: `${accuracy}%`, accent: 'text-white' },
    { label: 'Current Streak', value: `${profile.stats.currentStreak}x`, accent: 'text-emerald-300' },
  ];

  return (
    <main className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 sm:py-10 animate-fade-in-up">
      {/* Demo Notice */}
      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200">
        UI Preview Mode: Showing simulated fan profile data. Live user session &amp; MongoDB
        prediction stats connect in Phases 3 &amp; 6.
      </div>

      {/* Profile Header Card */}
      <section className="flex flex-col justify-between gap-6 rounded-2xl border border-emerald-500/20 bg-gradient-to-br from-pitch-900/80 via-navy-850 to-navy-950 p-6 shadow-glow sm:flex-row sm:items-center sm:p-8">
        <div className="flex items-center gap-4">
          <UserAvatar initials={profile.initials} accent={profile.accent} size="lg" />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-extrabold text-white sm:text-3xl">{profile.name}</h1>
              <span className="rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                {profile.role}
              </span>
            </div>
            <p className="mt-1 text-sm text-slate-300">{profile.email}</p>
            <p className="mt-0.5 text-xs text-slate-400">Member since {profile.joinedAt}</p>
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
            to="/"
            className="rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-bold text-navy-950 transition hover:bg-emerald-400 sm:text-sm"
          >
            Predict Live Matches
          </Link>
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
              My Prediction History (Demo)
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
                      : 'border-slate-800 bg-navy-900/75 text-slate-400 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {filteredHistory.length === 0 ? (
          <EmptyState
            title="No predictions in this category"
            description="Switch filters or visit a live Match Centre to preview making an over prediction."
          />
        ) : (
          <div className="space-y-3">
            {filteredHistory.map((item) => (
              <div
                key={item.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-slate-800 bg-navy-900/75 p-4 sm:flex-row sm:items-center"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to={`/matches/${item.matchId}`}
                      className="text-sm font-bold text-white transition hover:text-emerald-300"
                    >
                      {item.matchTitle}
                    </Link>
                    <span className="rounded bg-navy-800 px-2 py-0.5 text-[11px] font-semibold text-slate-300">
                      Inn {item.innings} • Over {item.targetOver}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300">Call: {item.predicted}</p>
                  <p className="text-[11px] text-slate-400">Result: {item.actual}</p>
                </div>

                <div className="flex shrink-0 items-center gap-3">
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider ${
                      item.status === 'settled'
                        ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                        : 'border-amber-500/35 bg-amber-500/10 text-amber-200'
                    }`}
                  >
                    {item.status}
                  </span>
                  <div className="min-w-[3.5rem] text-right">
                    <p className="text-base font-black tabular-nums text-emerald-300">
                      {item.pointsAwarded !== null ? `+${item.pointsAwarded}` : '—'}
                    </p>
                    <p className="text-[10px] uppercase tracking-wider text-slate-500">pts</p>
                  </div>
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
