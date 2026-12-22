import { Link } from 'react-router-dom';

function EmptyState({ title, description, actionLabel, actionTo }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-800/90 bg-navy-900/60 px-6 py-12 text-center">
      <div
        className="flex h-12 w-12 items-center justify-center rounded-xl border border-slate-700/80 bg-navy-850 text-slate-400"
        aria-hidden="true"
      >
        <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <circle cx="12" cy="12" r="9" />
          <path strokeLinecap="round" d="M12 8v4m0 4h.01" />
        </svg>
      </div>
      <h3 className="mt-4 text-base font-bold text-white sm:text-lg">{title}</h3>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-400">{description}</p>
      {actionLabel && actionTo && (
        <Link
          to={actionTo}
          className="mt-5 inline-flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-2 text-sm font-semibold text-emerald-300 transition hover:bg-emerald-500 hover:text-navy-950"
        >
          {actionLabel}
        </Link>
      )}
    </div>
  );
}

export default EmptyState;
