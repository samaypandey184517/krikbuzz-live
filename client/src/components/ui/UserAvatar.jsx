function UserAvatar({ initials, accent = '#10b981', size = 'md' }) {
  const sizeClasses =
    size === 'sm'
      ? 'h-8 w-8 text-[11px]'
      : size === 'lg'
        ? 'h-11 w-11 text-sm'
        : 'h-9 w-9 text-xs';

  return (
    <div
      className={`flex shrink-0 items-center justify-center rounded-full border border-white/10 bg-navy-900 font-extrabold uppercase tracking-wide ${sizeClasses}`}
      style={{
        color: accent,
        boxShadow: `inset 0 0 0 1px ${accent}55`,
      }}
      aria-hidden="true"
    >
      {initials}
    </div>
  );
}

export default UserAvatar;
