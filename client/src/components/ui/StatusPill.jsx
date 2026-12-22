const STATUS_CONFIG = {
  live: {
    label: 'LIVE',
    classes: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
    dot: 'bg-emerald-400 animate-live-pulse',
  },
  upcoming: {
    label: 'UPCOMING',
    classes: 'border-amber-500/35 bg-amber-500/10 text-amber-300',
    dot: 'bg-amber-400',
  },
  scheduled: {
    label: 'SCHEDULED',
    classes: 'border-amber-500/35 bg-amber-500/10 text-amber-300',
    dot: 'bg-amber-400',
  },
  paused: {
    label: 'PAUSED',
    classes: 'border-orange-500/40 bg-orange-500/10 text-orange-300',
    dot: 'bg-orange-400',
  },
  completed: {
    label: 'COMPLETED',
    classes: 'border-slate-600/60 bg-slate-700/40 text-slate-300',
    dot: 'bg-slate-400',
  },
  innings_break: {
    label: 'INNINGS BREAK',
    classes: 'border-sky-500/40 bg-sky-500/10 text-sky-300',
    dot: 'bg-sky-400',
  },
};

function StatusPill({ status, size = 'sm' }) {
  const config = STATUS_CONFIG[status] || STATUS_CONFIG.upcoming;
  const sizeClasses = size === 'md' ? 'px-3 py-1 text-xs' : 'px-2.5 py-0.5 text-[11px]';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-semibold uppercase tracking-wider ${sizeClasses} ${config.classes}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${config.dot}`} aria-hidden="true" />
      {config.label}
    </span>
  );
}

export default StatusPill;
