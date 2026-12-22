const BALL_STYLES = {
  '0': {
    label: '0',
    aria: 'Dot ball, no run',
    classes: 'border-slate-700 bg-navy-900 text-slate-400',
  },
  '1': {
    label: '1',
    aria: 'One run',
    classes: 'border-slate-600/80 bg-navy-800 text-slate-100',
  },
  '2': {
    label: '2',
    aria: 'Two runs',
    classes: 'border-teal-500/35 bg-teal-500/10 text-teal-200',
  },
  '3': {
    label: '3',
    aria: 'Three runs',
    classes: 'border-cyan-500/40 bg-cyan-500/15 text-cyan-200',
  },
  '4': {
    label: '4',
    aria: 'Four runs, boundary',
    classes: 'border-sky-400/60 bg-sky-500/20 text-sky-200',
  },
  '6': {
    label: '6',
    aria: 'Six runs, maximum boundary',
    classes: 'border-emerald-400/60 bg-emerald-500/25 text-emerald-200',
  },
  W: {
    label: 'W',
    aria: 'Wicket',
    classes: 'border-rose-500/60 bg-rose-500/20 text-rose-200',
  },
  Wd: {
    label: 'Wd',
    aria: 'Wide ball, extra run',
    classes: 'border-amber-500/50 bg-amber-500/15 text-amber-200',
  },
  Nb: {
    label: 'Nb',
    aria: 'No-ball, extra run',
    classes: 'border-orange-500/50 bg-orange-500/15 text-orange-200',
  },
};

export function getBallMeta(ball) {
  const key = String(ball);
  return (
    BALL_STYLES[key] || {
      label: key,
      aria: `Delivery result: ${key}`,
      classes: 'border-slate-700 bg-navy-900 text-slate-200',
    }
  );
}

export const BALL_LEGEND = [
  { code: '0', text: 'Dot' },
  { code: '1', text: '1' },
  { code: '2', text: '2' },
  { code: '3', text: '3' },
  { code: '4', text: 'Four' },
  { code: '6', text: 'Six' },
  { code: 'W', text: 'Wicket' },
  { code: 'Wd', text: 'Wide' },
  { code: 'Nb', text: 'No-ball' },
];

function BallBadge({ ball, size = 'md' }) {
  const meta = getBallMeta(ball);
  const sizeClass =
    size === 'sm'
      ? 'h-6 min-w-[1.5rem] px-1 text-[10px]'
      : size === 'lg'
        ? 'h-9 min-w-[2.25rem] px-1.5 text-xs'
        : 'h-8 min-w-[2rem] px-1.5 text-[11px]';

  return (
    <span
      role="img"
      aria-label={meta.aria}
      title={meta.aria}
      className={`inline-flex shrink-0 items-center justify-center rounded-full border font-extrabold tabular-nums transition ${sizeClass} ${meta.classes}`}
    >
      {meta.label}
    </span>
  );
}

export default BallBadge;
