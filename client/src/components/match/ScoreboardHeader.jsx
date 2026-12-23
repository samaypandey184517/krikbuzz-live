import { Link } from 'react-router-dom';
import StatusPill from '../ui/StatusPill.jsx';
import TeamBadge from '../ui/TeamBadge.jsx';

function ScoreboardHeader({ match, inningsLabel, toss }) {
  const { home, away } = match.teams;
  const isUpcoming = match.status === 'upcoming';
  const showTarget = !isUpcoming && match.target !== null;
  const showRrr =
    (match.status === 'live' || match.status === 'innings_break') && match.rrr !== null;

  return (
    <section
      aria-label="Match scoreboard header"
      className="relative overflow-hidden rounded-2xl border border-emerald-500/25 bg-gradient-to-br from-pitch-900/90 via-navy-850 to-navy-950 p-5 shadow-glow sm:p-7"
    >
      <div
        className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-emerald-500/10 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative space-y-5">
        {/* Back link + badges */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 transition hover:text-emerald-300 sm:text-sm"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 18l-6-6 6-6" />
            </svg>
            All Matches
          </Link>

          <div className="flex flex-wrap items-center gap-2">
            <StatusPill status={match.status} size="md" />
            <span className="rounded-full border border-slate-700/80 bg-navy-900/80 px-3 py-1 text-xs font-semibold text-slate-200">
              {match.format}
            </span>
            {match.isDemo && (
              <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-medium text-amber-200">
                Synthetic Demo Match
              </span>
            )}
          </div>
        </div>

        {/* Title & Venue */}
        <div className="flex flex-col gap-1">
          <p className="text-xs font-semibold uppercase tracking-widest text-emerald-400">
            {match.series}
          </p>
          <h1 className="text-xl font-extrabold tracking-tight text-white sm:text-3xl">
            {match.title}
          </h1>
          <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-300 sm:text-sm">
            <span>{match.venue}</span>
            {inningsLabel && (
              <>
                <span className="hidden text-slate-600 sm:inline">•</span>
                <span className="font-medium text-emerald-300">{inningsLabel}</span>
              </>
            )}
          </div>
        </div>

        {/* Teams Score Cards */}
        <div className="grid gap-3 md:grid-cols-2">
          {[home, away].map((team) => {
            const isBatting = match.battingTeam === team.shortName;
            return (
              <div
                key={team.shortName}
                className={`flex items-center justify-between gap-4 rounded-xl border p-4 transition ${
                  isBatting
                    ? 'border-emerald-500/35 bg-navy-900/85'
                    : 'border-white/10 bg-navy-900/45'
                }`}
              >
                <div className="flex min-w-0 items-center gap-3.5">
                  <TeamBadge shortName={team.shortName} accent={team.accent} size="lg" />
                  <div className="min-w-0">
                    <p className="truncate text-base font-bold text-white sm:text-lg">
                      {team.name}
                    </p>
                    <p className="text-xs font-medium text-slate-400">
                      {team.shortName}
                      {isBatting ? ' • Batting' : ''}
                    </p>
                  </div>
                </div>

                {isUpcoming ? (
                  <div className="text-right">
                    <p className="text-sm font-semibold text-amber-200">{match.startTime}</p>
                    <p className="text-xs text-slate-400">{match.scheduledDate}</p>
                  </div>
                ) : (
                  <div className="text-right">
                    <p className="text-2xl font-black tabular-nums text-white sm:text-3xl">
                      {team.score}
                    </p>
                    {team.overs !== null && (
                      <p className="text-xs font-medium tabular-nums text-slate-300">
                        ({team.overs} ov)
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Status Note & Key Rate Chips */}
        <div className="flex flex-col gap-3 border-t border-white/10 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-emerald-300 sm:text-base">
              {match.result || match.statusNote}
            </p>
            {toss && <p className="mt-0.5 text-xs text-slate-400">{toss}</p>}
          </div>

          {!isUpcoming && (
            <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm">
              {match.crr !== null && (
                <span className="rounded-lg border border-slate-700/80 bg-navy-900/80 px-3 py-1.5 text-slate-300">
                  CRR: <strong className="tabular-nums text-white">{match.crr}</strong>
                </span>
              )}
              {showTarget && (
                <span className="rounded-lg border border-slate-700/80 bg-navy-900/80 px-3 py-1.5 text-slate-300">
                  Target: <strong className="tabular-nums text-white">{match.target}</strong>
                </span>
              )}
              {showRrr && (
                <span className="rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-3 py-1.5 text-emerald-200">
                  RRR: <strong className="tabular-nums text-white">{match.rrr}</strong>
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export default ScoreboardHeader;
