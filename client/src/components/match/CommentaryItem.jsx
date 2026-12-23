import BallBadge from '../ui/BallBadge.jsx';

const CARD_ACCENTS = {
  wicket: 'border-rose-500/40 bg-rose-500/[0.06]',
  boundary: 'border-emerald-500/35 bg-emerald-500/[0.05]',
  extra: 'border-amber-500/30 bg-amber-500/[0.04]',
  regular: 'border-slate-800/90 bg-navy-850/85',
};

function CommentaryItem({ item }) {
  const accentClass = CARD_ACCENTS[item.type] || CARD_ACCENTS.regular;

  return (
    <article
      className={`flex gap-3.5 rounded-2xl border p-4 transition sm:gap-4 sm:p-5 ${accentClass}`}
    >
      {/* Over & Ball badge column */}
      <div className="flex w-12 shrink-0 flex-col items-center gap-1.5 pt-0.5">
        <span className="text-xs font-extrabold tabular-nums text-slate-200">{item.over}</span>
        <BallBadge ball={item.ball} size="md" />
      </div>

      {/* Commentary content */}
      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-semibold text-slate-300 sm:text-sm">
            <span className="text-white">{item.bowler}</span>
            <span className="mx-1.5 text-slate-500">to</span>
            <span className="text-white">{item.batter}</span>
          </p>
          <span
            className={`rounded-md px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide ${
              item.type === 'wicket'
                ? 'bg-rose-500/20 text-rose-200'
                : item.type === 'boundary'
                  ? 'bg-emerald-500/20 text-emerald-200'
                  : item.type === 'extra'
                    ? 'bg-amber-500/20 text-amber-200'
                    : 'bg-navy-900 text-slate-300'
            }`}
          >
            {item.runsText}
          </span>
        </div>

        <p className="text-sm leading-relaxed text-slate-200">{item.text}</p>

        {item.aiCommentary && (
          <div className="flex items-start gap-2 rounded-xl border border-indigo-400/25 bg-indigo-500/10 px-3 py-2 text-xs text-indigo-100">
            <span className="mt-0.5 shrink-0 rounded bg-indigo-400/20 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-indigo-200">
              {item.aiStatus === 'fallback' ? 'AI Fallback' : 'AI'}
            </span>
            <p className="leading-relaxed">{item.aiCommentary}</p>
          </div>
        )}
      </div>
    </article>
  );
}

export default CommentaryItem;
