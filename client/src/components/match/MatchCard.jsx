import { Link } from 'react-router-dom';
import StatusPill from '../ui/StatusPill.jsx';
import TeamBadge from '../ui/TeamBadge.jsx';

function MatchCard({ match }) {
  const { home, away } = match.teams;
  const isUpcoming = match.status === 'upcoming';

  return (
    <Link
      to={`/matches/${match.id}`}
      className="group flex h-full flex-col justify-between rounded-2xl border border-slate-800/90 bg-navy-850/90 p-5 shadow-card transition duration-200 hover:-translate-y-0.5 hover:border-emerald-500/40 hover:bg-navy-800/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400"
    >
      <div>
        {/* Card header */}
        <div className="flex items-center justify-between gap-2">
          <StatusPill status={match.status} />
          <span className="rounded-md border border-slate-700/80 bg-navy-900 px-2 py-0.5 text-[11px] font-semibold text-slate-300">
            {match.format}
          </span>
        </div>

        <p className="mt-3 truncate text-xs font-medium text-slate-400">{match.series}</p>

        {/* Teams */}
        <div className="mt-4 space-y-3">
          {[home, away].map((team) => (
            <div key={team.shortName} className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <TeamBadge shortName={team.shortName} accent={team.accent} size="sm" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-white">{team.name}</p>
                  <p className="text-[11px] text-slate-400">{team.shortName}</p>
                </div>
              </div>

              {isUpcoming ? (
                <span className="text-xs font-semibold text-slate-500">—</span>
              ) : (
                <div className="text-right">
                  <p className="text-sm font-extrabold tabular-nums text-white">{team.score}</p>
                  {team.overs !== null && (
                    <p className="text-[11px] tabular-nums text-slate-400">({team.overs} ov)</p>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Status / result line */}
        <p
          className={`mt-4 rounded-lg px-3 py-2 text-xs font-medium ${
            match.status === 'live'
              ? 'bg-emerald-500/10 text-emerald-300'
              : match.status === 'upcoming'
                ? 'bg-amber-500/10 text-amber-200'
                : 'bg-navy-900/80 text-slate-300'
          }`}
        >
          {match.result || match.statusNote}
        </p>
      </div>

      {/* Footer */}
      <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-800/80 pt-3.5 text-xs">
        <span className="truncate text-slate-400">{match.venue}</span>
        <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-emerald-400 transition group-hover:text-emerald-300">
          View Details
          <svg
            className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            aria-hidden="true"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 6l6 6-6 6" />
          </svg>
        </span>
      </div>
    </Link>
  );
}

export default MatchCard;
