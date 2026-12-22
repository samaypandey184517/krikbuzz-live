function TeamBadge({ shortName, accent = '#10b981', size = 'md' }) {
  const sizeMap = {
    sm: 'h-9 w-9 text-[11px]',
    md: 'h-11 w-11 text-xs',
    lg: 'h-14 w-14 text-sm',
  };

  return (
    <div
      className={`flex shrink-0 items-center justify-center rounded-xl border border-white/10 bg-navy-900 font-extrabold tracking-wide text-white shadow-inner ${sizeMap[size] || sizeMap.md}`}
      style={{
        boxShadow: `inset 0 0 0 1px ${accent}55, 0 6px 18px -10px ${accent}`,
      }}
      aria-hidden="true"
    >
      <span style={{ color: accent }}>{shortName}</span>
    </div>
  );
}

export default TeamBadge;
