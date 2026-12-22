import { useState } from 'react';
import { MOCK_LEADERBOARD } from '../data/mockCommunity.js';
import LeaderboardTable from '../components/predictions/LeaderboardTable.jsx';

function LeaderboardPage() {
  const [showEmptyPreview, setShowEmptyPreview] = useState(false);

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 sm:py-10 animate-fade-in-up">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-emerald-400">
            Predictor Rankings
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-white sm:text-3xl">
            Live Leaderboard
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Simulated predictor standings — real over settlement connects in Phase 6.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowEmptyPreview((prev) => !prev)}
          className="w-fit rounded-xl border border-slate-700/80 bg-navy-900 px-3.5 py-2 text-xs font-semibold text-slate-300 transition hover:border-emerald-500/40 hover:text-emerald-300"
        >
          {showEmptyPreview ? 'Show Demo Rankings' : 'Preview Empty State'}
        </button>
      </div>

      <LeaderboardTable
        entries={showEmptyPreview ? [] : MOCK_LEADERBOARD}
        title="Global Demo Leaderboard"
      />
    </main>
  );
}

export default LeaderboardPage;
