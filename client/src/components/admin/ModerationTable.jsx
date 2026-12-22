import EmptyState from '../ui/EmptyState.jsx';

function ModerationTable({ messages = [], onToggleDelete }) {
  return (
    <section
      aria-labelledby="moderation-heading"
      className="space-y-4 rounded-2xl border border-slate-800/90 bg-navy-850/90 p-5 shadow-card sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-emerald-400">
            Community Safety
          </p>
          <h2 id="moderation-heading" className="mt-1 text-lg font-bold text-white">
            Chat Moderation (Demo)
          </h2>
        </div>
        <span className="text-xs text-slate-400">
          {messages.filter((m) => !m.isDeleted).length} visible •{' '}
          {messages.filter((m) => m.isDeleted).length} hidden
        </span>
      </div>

      {messages.length === 0 ? (
        <EmptyState
          title="No chat messages to moderate"
          description="Incoming fan chat messages across matches will appear here for review."
        />
      ) : (
        <div className="space-y-3">
          {messages.map((item) => (
            <div
              key={item.id}
              className={`flex flex-col justify-between gap-3 rounded-xl border p-4 sm:flex-row sm:items-center ${
                item.isDeleted
                  ? 'border-rose-500/30 bg-rose-500/[0.06] opacity-75'
                  : 'border-slate-800 bg-navy-900/75'
              }`}
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-bold text-white">{item.username}</span>
                  <span className="rounded bg-navy-800 px-1.5 py-0.5 text-[10px] font-semibold text-slate-300">
                    {item.matchLabel}
                  </span>
                  <span className="tabular-nums text-slate-500">{item.timestamp}</span>
                  {item.isDeleted && (
                    <span className="rounded bg-rose-500/20 px-1.5 py-0.5 text-[10px] font-bold uppercase text-rose-200">
                      Hidden (Demo)
                    </span>
                  )}
                </div>
                <p
                  className={`break-words text-sm ${
                    item.isDeleted ? 'line-through text-slate-500' : 'text-slate-200'
                  }`}
                >
                  {item.message}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onToggleDelete?.(item.id)}
                className={`shrink-0 rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                  item.isDeleted
                    ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500 hover:text-navy-950'
                    : 'border-rose-500/40 bg-rose-500/15 text-rose-200 hover:bg-rose-500 hover:text-white'
                }`}
              >
                {item.isDeleted ? 'Restore' : 'Hide Message'}
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export default ModerationTable;
