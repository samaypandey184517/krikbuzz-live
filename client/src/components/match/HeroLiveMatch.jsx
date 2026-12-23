import { Link } from 'react-router-dom';
import StatusPill from '../ui/StatusPill.jsx';
import TeamBadge from '../ui/TeamBadge.jsx';

function getBallBadgeClass(ball) {
  if (ball === 'W') return 'border-rose-500/50 bg-rose-500/20 text-rose-300';
  if (ball === '6') return 'border-emerald-400/50 bg-emerald-500/25 text-emerald-200';
  if (ball === '4') return 'border-sky-400/50 bg-sky-500/20 text-sky-200';
  return 'border-slate-700 bg-navy-900 text-slate-300';
}

function HeroLiveMatch({ match }) {
  if (!match) return null;

  const { home, away } = match.teams;

  return (
    <section
      aria-label="Featured live match"
      className="relative overflow-hidden rounded-2xl border border-emerald-500/25 bg-gradient-to-br from-pitch-900/90 via-navy-850 to-navy-950 p-5 shadow-glow sm:p-8 animate-fade-in-up"
    >
      {/* Subtle decorative glow */}
      <div
        className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-emerald-500/10 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative flex flex-col gap-6">
        {/* Top bar: status, format, venue */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <StatusPill status={match.status} size="md" />
            <span className="rounded-full border border-slate-700/80 bg-navy-900/80 px-3 py-1 text-xs font-semibold text-slate-200">
              {match.format}
            </span>
            {match.isDemo && (
              <span className="rounded-full border border-slate-700/60 bg-navy-900/60 px-2.5 py-0.5 text-[11px] font-medium uppercase tracking-wider text-slate-400">
                Synthetic Demo
              </span>
            )}
          </div>

          <p className="flex items-center gap-1.5 text-xs text-slate-300 sm:text-sm">
            <svg
              className="h-4 w-4 shrink-0 text-emerald-400"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 21s7-4.5 7-11a7 7 0 1 0-14 0c0 6.5 7 11 7 11Z"
              />
              <circle cx="12" cy="10" r="2.5" />
            </svg>
            <span>{match.venue}</span>
          </p>
        </div>

        {/* Title */}
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-emerald-400">
            Featured Live Match
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            {match.title}
          </h1>
        </div>

        {/* Teams & Scores */}
        <div className="grid gap-4 md:grid-cols-[1fr_auto_1fr] md:items-center">
          {/* Home Team */}
          <div className="flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-navy-900/75 p-4">
            <div className="flex items-center gap-3.5">
              <TeamBadge shortName={home.shortName} accent={home.accent} size="lg" />
              <div>
                <p className="text-base font-bold text-white sm:text-lg">{home.name}</p>
                <p className="text-xs font-medium text-slate-400">
                  {home.shortName}
                  {match.battingTeam === home.shortName ? ' • Batting' : ''}
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-2xl font-black tabular-nums text-white sm:text-3xl">
                {home.score}
              </p>
              <p className="text-xs font-medium tabular-nums text-emerald-300">
                ({home.overs} ov)
              </p>
            </div>
          </div>

          <div className="hidden text-xs font-bold uppercase tracking-widest text-slate-500 md:block">
            VS
          </div>

          {/* Away Team */}
          <div className="flex items-center justify-between gap-4 rounded-xl border border-white/5 bg-navy-900/45 p-4">
            <div className="flex items-center gap-3.5">
              <TeamBadge shortName={away.shortName} accent={away.accent} size="lg" />
              <div>
                <p className="text-base font-bold text-slate-100 sm:text-lg">{away.name}</p>
                <p className="text-xs font-medium text-slate-400">
                  {away.shortName}
                  {match.battingTeam === away.shortName ? ' • Batting' : ''}
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-2xl font-extrabold tabular-nums text-slate-200 sm:text-3xl">
                {away.score}
              </p>
              <p className="text-xs font-medium tabular-nums text-slate-400">
                ({away.overs} ov)
              </p>
            </div>
          </div>
        </div>

        {/* Equation + stats + CTA */}
        <div className="flex flex-col gap-5 border-t border-white/10 pt-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-3">
            <p className="text-sm font-semibold text-emerald-300 sm:text-base">
              {match.statusNote}
            </p>

            <div className="flex flex-wrap items-center gap-2.5 text-xs sm:text-sm">
              <span className="rounded-lg border border-slate-700/70 bg-navy-900/80 px-3 py-1.5 text-slate-300">
                CRR: <strong className="tabular-nums text-white">{match.crr}</strong>
              </span>
              {match.target !== null && (
                <span className="rounded-lg border border-slate-700/70 bg-navy-900/80 px-3 py-1.5 text-slate-300">
                  Target: <strong className="tabular-nums text-white">{match.target}</strong>
                </span>
              )}
              {match.rrr !== null && (
                <span className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-emerald-200">
                  RRR: <strong className="tabular-nums text-white">{match.rrr}</strong>
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            {/* Recent balls */}
            {match.recentBalls.length > 0 && (
              <div className="flex items-center gap-1.5" aria-label="Recent deliveries">
                <span className="mr-1 text-[11px] font-medium uppercase tracking-wider text-slate-400">
                  Recent
                </span>
                {match.recentBalls.map((ball, index) => (
                  <span
                    key={`${match.id}-ball-${index}`}
                    className={`flex h-7 w-7 items-center justify-center rounded-full border text-xs font-bold tabular-nums ${getBallBadgeClass(ball)}`}
                  >
                    {ball}
                  </span>
                ))}
              </div>
            )}

            <Link
              to={`/matches/${match.id}`}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-bold text-navy-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
            >
              View Match Centre
              <svg
                className="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                aria-hidden="true"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14m-6-6 6 6-6 6" />
              </svg>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

export default HeroLiveMatch;
