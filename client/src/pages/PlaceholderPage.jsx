import { Link, useParams } from 'react-router-dom';

function PlaceholderPage({ title, description, upcomingPhase }) {
  const { matchId } = useParams();

  return (
    <main className="mx-auto max-w-3xl px-4 py-20 sm:px-6">
      <div className="rounded-2xl border border-slate-800 bg-navy-850/90 p-8 text-center shadow-card">
        <span className="inline-block rounded-full border border-emerald-500/35 bg-emerald-500/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-emerald-300">
          {upcomingPhase}
        </span>
        <h1 className="mt-4 text-2xl font-extrabold text-white sm:text-3xl">{title}</h1>
        {matchId && (
          <p className="mt-2 text-xs font-medium text-emerald-300">
            Selected Match ID: <code className="rounded bg-navy-950 px-2 py-0.5">{matchId}</code>
          </p>
        )}
        <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-slate-400">
          {description}
        </p>
        <Link
          to="/"
          className="mt-7 inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-bold text-navy-950 transition hover:bg-emerald-400"
        >
          ← Back to Dashboard
        </Link>
      </div>
    </main>
  );
}

export default PlaceholderPage;
