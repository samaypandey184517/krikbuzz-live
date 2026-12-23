import { getInitials } from '../../utils/matchAdapter.js';
import EmptyState from '../ui/EmptyState.jsx';
import UserAvatar from '../ui/UserAvatar.jsx';

const TOP_RANK_BADGE = {
  1: 'border-amber-400/50 bg-amber-400/20 text-amber-200',
  2: 'border-slate-300/40 bg-slate-300/15 text-slate-200',
  3: 'border-orange-400/45 bg-orange-500/15 text-orange-200',
};

function getRowHighlight(entry, isCurrentUser) {
  if (isCurrentUser) {
    return 'bg-emerald-500/15 ring-1 ring-inset ring-emerald-500/40';
  }
  if (entry.rank <= 3) {
    return 'bg-navy-800/45';
  }
  return 'hover:bg-navy-800/40';
}

function LeaderboardTable({
  entries = [],
  loading = false,
  error = '',
  onRetry,
  currentUserId = null,
  title = 'Live Leaderboard',
}) {
  if (loading && !entries.length) {
    return (
      <section className="rounded-2xl border border-slate-800/90 bg-navy-850/90 p-6 text-center text-sm text-slate-300">
        Loading live leaderboard...
      </section>
    );
  }

  if (error && !entries.length) {
    return (
      <section className="space-y-3 rounded-2xl border border-rose-500/40 bg-rose-500/10 p-6 text-center">
        <p className="text-sm font-medium text-rose-200">{error}</p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="rounded-xl border border-rose-400/50 bg-navy-900 px-4 py-2 text-xs font-bold text-rose-200 transition hover:bg-rose-500/20"
          >
            Retry
          </button>
        )}
      </section>
    );
  }

  if (!entries.length) {
    return (
      <section className="rounded-2xl border border-slate-800/90 bg-navy-850/90 p-5 sm:p-6">
        <h2 className="mb-4 text-lg font-bold text-white">{title}</h2>
        <EmptyState
          title="No settled predictions yet"
          description="Sign in, pick a bucket (0-5, 6-10, or 11+) for an upcoming over in the Live Match Centre, and wait for that over (6 legal balls) to finish to earn leaderboard points!"
          actionLabel="Predict on Live Match →"
          actionTo="/matches/demo"
        />
      </section>
    );
  }

  return (
    <section
      aria-labelledby="leaderboard-heading"
      className="overflow-hidden rounded-2xl border border-slate-800/90 bg-navy-850/90 shadow-card"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 px-5 py-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-emerald-400">
            Top Predictors
          </p>
          <h2 id="leaderboard-heading" className="mt-0.5 text-lg font-bold text-white">
            {title}
          </h2>
        </div>
        <span className="rounded-full border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-200">
          {loading ? 'Refreshing...' : 'Live Rankings'}
        </span>
      </div>

      {/* Desktop & Tablet Table */}
      <div className="hidden overflow-x-auto sm:block">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-slate-800/80 bg-navy-900/70 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <th className="px-5 py-3">Rank</th>
              <th className="px-3 py-3">Fan</th>
              <th className="px-3 py-3 text-right">Points</th>
              <th className="px-3 py-3 text-right">Correct</th>
              <th className="px-5 py-3 text-right">Accuracy</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            {entries.map((entry) => {
              const isMe =
                Boolean(currentUserId) && String(entry.userId) === String(currentUserId);
              const rankBadge =
                TOP_RANK_BADGE[entry.rank] || 'border-slate-700 bg-navy-900 text-slate-300';
              const totalCount = entry.predictionsCount ?? entry.totalPredictions ?? 0;
              const accuracy = entry.accuracyPercent ?? entry.accuracy ?? 0;

              return (
                <tr key={entry.userId} className={getRowHighlight(entry, isMe)}>
                  <td className="px-5 py-3">
                    <span
                      className={`inline-flex h-7 w-7 items-center justify-center rounded-lg border text-xs font-extrabold tabular-nums ${rankBadge}`}
                    >
                      #{entry.rank}
                    </span>
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-3">
                      <UserAvatar initials={getInitials(entry.name)} size="sm" />
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-white">{entry.name}</span>
                        {isMe && (
                          <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                            You
                          </span>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-3 text-right font-extrabold tabular-nums text-emerald-300">
                    {entry.totalPoints}
                  </td>
                  <td className="px-3 py-3 text-right tabular-nums text-slate-300">
                    {entry.correctPredictions}/{totalCount}
                  </td>
                  <td className="px-5 py-3 text-right font-semibold tabular-nums text-slate-200">
                    {accuracy}%
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Card List */}
      <div className="divide-y divide-slate-800/60 sm:hidden">
        {entries.map((entry) => {
          const isMe = Boolean(currentUserId) && String(entry.userId) === String(currentUserId);
          const rankBadge =
            TOP_RANK_BADGE[entry.rank] || 'border-slate-700 bg-navy-900 text-slate-300';
          const totalCount = entry.predictionsCount ?? entry.totalPredictions ?? 0;
          const accuracy = entry.accuracyPercent ?? entry.accuracy ?? 0;

          return (
            <div
              key={entry.userId}
              className={`flex items-center justify-between gap-3 px-4 py-3.5 ${getRowHighlight(
                entry,
                isMe
              )}`}
            >
              <div className="flex min-w-0 items-center gap-3">
                <span
                  className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border text-xs font-extrabold tabular-nums ${rankBadge}`}
                >
                  {entry.rank}
                </span>
                <UserAvatar initials={getInitials(entry.name)} size="sm" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-white">
                    {entry.name} {isMe ? '(You)' : ''}
                  </p>
                  <p className="text-[11px] tabular-nums text-slate-400">
                    {entry.correctPredictions}/{totalCount} correct • {accuracy}%
                  </p>
                </div>
              </div>

              <div className="shrink-0 text-right">
                <p className="text-base font-black tabular-nums text-emerald-300">
                  {entry.totalPoints}
                </p>
                <p className="text-[10px] uppercase tracking-wider text-slate-400">pts</p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export default LeaderboardTable;
