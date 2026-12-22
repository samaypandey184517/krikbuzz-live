function MatchFilters({ tabs, activeTab, onChange, counts }) {
  return (
    <div
      className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1"
      role="tablist"
      aria-label="Match categories"
    >
      {tabs.map((tab) => {
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(tab.id)}
            className={`inline-flex shrink-0 items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400 ${
              isActive
                ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300 shadow-sm'
                : 'border-slate-800 bg-navy-900/70 text-slate-400 hover:border-slate-700 hover:text-slate-200'
            }`}
          >
            <span>{tab.label}</span>
            <span
              className={`rounded-md px-1.5 py-0.5 text-[11px] font-bold tabular-nums ${
                isActive ? 'bg-emerald-500/25 text-emerald-200' : 'bg-navy-800 text-slate-400'
              }`}
            >
              {counts[tab.id] ?? 0}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export default MatchFilters;
