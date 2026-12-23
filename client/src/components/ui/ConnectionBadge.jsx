const STATUS_META = {
  connecting: {
    label: 'Connecting',
    classes: 'border-amber-500/40 bg-amber-500/10 text-amber-200',
    dot: 'bg-amber-400 animate-live-pulse',
  },
  connected: {
    label: 'Connected',
    classes: 'border-emerald-500/45 bg-emerald-500/15 text-emerald-300',
    dot: 'bg-emerald-400 animate-live-pulse',
  },
  reconnecting: {
    label: 'Reconnecting',
    classes: 'border-orange-500/45 bg-orange-500/15 text-orange-200',
    dot: 'bg-orange-400 animate-live-pulse',
  },
  disconnected: {
    label: 'Disconnected',
    classes: 'border-rose-500/40 bg-rose-500/10 text-rose-200',
    dot: 'bg-rose-400',
  },
};

function ConnectionBadge({ status = 'disconnected', attempt = 0, lastSeq = 0 }) {
  const meta = STATUS_META[status] || STATUS_META.disconnected;
  const suffix =
    status === 'reconnecting' && attempt > 0
      ? ` (#${attempt})`
      : lastSeq > 0 && status === 'connected'
        ? ` • seq ${lastSeq}`
        : '';

  return (
    <span
      role="status"
      aria-live="polite"
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold ${meta.classes}`}
    >
      <span className={`h-2 w-2 rounded-full ${meta.dot}`} aria-hidden="true" />
      <span>
        {meta.label}
        {suffix}
      </span>
    </span>
  );
}

export default ConnectionBadge;
