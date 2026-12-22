import { Link } from 'react-router-dom';
import TeamBadge from '../ui/TeamBadge.jsx';

function UpcomingFixtures({ fixtures }) {
  if (!fixtures.length) return null;

  return (
    <section aria-labelledby="upcoming-heading" className="space-y-4">
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-amber-400">
          Schedule
        </p>
        <h2 id="upcoming-heading" className="mt-1 text-xl font-bold text-white sm:text-2xl">
          Upcoming Matches
        </h2>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {fixtures.map((match) => {
          const { home, away } = match.teams;
          return (
            <Link
              key={match.id}
              to={`/matches/${match.id}`}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-800/90 bg-navy-850/85 p-5 transition hover:border-amber-500/40 hover:bg-navy-800/80"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-md border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-amber-300">
                  {match.format}
                </span>
                <span className="text-xs font-medium text-slate-300">
                  {match.scheduledDate} • {match.startTime}
                </span>
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <TeamBadge shortName={home.shortName} accent={home.accent} size="sm" />
                  <span className="text-sm font-bold text-white">{home.name}</span>
                </div>
                <span className="text-xs font-bold uppercase text-slate-500">vs</span>
                <div className="flex items-center gap-2.5">
                  <span className="text-sm font-bold text-white">{away.name}</span>
                  <TeamBadge shortName={away.shortName} accent={away.accent} size="sm" />
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-slate-800/80 pt-3 text-xs text-slate-400">
                <span className="truncate">{match.venue}</span>
                <span className="shrink-0 font-semibold text-emerald-400">Details →</span>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

export default UpcomingFixtures;
