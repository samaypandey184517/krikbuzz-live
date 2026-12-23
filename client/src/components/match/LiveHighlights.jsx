import { Link } from 'react-router-dom';

const HIGHLIGHT_STYLES = {
  six: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
  four: 'border-sky-500/40 bg-sky-500/15 text-sky-300',
  wicket: 'border-rose-500/40 bg-rose-500/15 text-rose-300',
  moment: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
};

function LiveHighlights({ highlights }) {
  return (
    <section aria-labelledby="highlights-heading" className="space-y-4">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-emerald-400">
            Key Moments
          </p>
          <h2 id="highlights-heading" className="mt-1 text-xl font-bold text-white sm:text-2xl">
            Live Match Highlights
          </h2>
        </div>
        <span className="text-xs text-slate-400">Recent match events</span>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {highlights.map((item) => (
          <Link
            key={item.id}
            to={`/matches/${item.matchId}`}
            className="group flex items-start gap-4 rounded-2xl border border-slate-800/90 bg-navy-850/85 p-4 transition hover:border-emerald-500/35 hover:bg-navy-800/80"
          >
            <span
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border text-xs font-black tracking-wide ${
                HIGHLIGHT_STYLES[item.type] || HIGHLIGHT_STYLES.moment
              }`}
            >
              {item.badge}
            </span>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                <span className="font-semibold text-slate-200">{item.matchLabel}</span>
                <span>•</span>
                <span className="tabular-nums text-emerald-400">Over {item.over}</span>
              </div>
              <h3 className="mt-1 text-sm font-bold text-white group-hover:text-emerald-300">
                {item.title}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">{item.commentary}</p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

export default LiveHighlights;
