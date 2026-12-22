import BallBadge, { BALL_LEGEND } from '../ui/BallBadge.jsx';

function RecentOversStrip({ recentOvers = [] }) {
  if (!recentOvers.length) return null;

  return (
    <section
      aria-label="Recent overs"
      className="rounded-2xl border border-slate-800/90 bg-navy-850/85 p-4 sm:p-5"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-200">
          Recent Overs
        </h2>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] text-slate-400">
          {BALL_LEGEND.map((item) => (
            <span key={item.code} className="inline-flex items-center gap-1">
              <BallBadge ball={item.code} size="sm" />
              <span>{item.text}</span>
            </span>
          ))}
        </div>
      </div>

      <div className="no-scrollbar mt-4 flex items-center gap-4 overflow-x-auto pb-1">
        {recentOvers.map((overGroup) => (
          <div
            key={overGroup.over}
            className="flex shrink-0 items-center gap-2 rounded-xl border border-slate-800 bg-navy-900/75 px-3 py-2"
          >
            <span className="mr-1 text-xs font-bold uppercase tracking-wide text-slate-400 tabular-nums">
              Ov {overGroup.over}
            </span>
            <div className="flex items-center gap-1.5">
              {overGroup.balls.map((ball, index) => (
                <BallBadge key={`${overGroup.over}-${index}`} ball={ball} size="md" />
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export default RecentOversStrip;
