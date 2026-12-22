import { useEffect, useState } from 'react';
import EmptyState from '../ui/EmptyState.jsx';

function OverPredictionPanel({ match, config }) {
  const [selectedRuns, setSelectedRuns] = useState(null);
  const [selectedWickets, setSelectedWickets] = useState(null);
  const [selectedBoundary, setSelectedBoundary] = useState(null);
  const [error, setError] = useState('');
  const [confirmedPrediction, setConfirmedPrediction] = useState(null);
  const [history, setHistory] = useState(config?.history || []);

  useEffect(() => {
    setSelectedRuns(null);
    setSelectedWickets(null);
    setSelectedBoundary(null);
    setError('');
    setConfirmedPrediction(null);
    setHistory(config?.history || []);
  }, [match?.id, config]);

  if (!match || !config || !config.canPredict) {
    return (
      <section className="rounded-2xl border border-slate-800/90 bg-navy-850/90 p-5 sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-white">Over Predictions</h2>
          <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-medium text-amber-200">
            Demo Preview
          </span>
        </div>
        <EmptyState
          title="Predictions unavailable for this match"
          description={
            match?.status === 'completed'
              ? 'This match has finished. Over predictions are closed.'
              : 'Over predictions open once the match is live. Choose a live match to try the demo predictor.'
          }
        />
      </section>
    );
  }

  function handleSubmit(event) {
    event.preventDefault();

    if (!selectedRuns || !selectedWickets || selectedBoundary === null) {
      setError('Please select runs, wickets, and a boundary call before submitting.');
      return;
    }

    setError('');
    const summaryText = `${selectedRuns.label} • ${selectedWickets.label} • Boundary: ${
      selectedBoundary ? 'Yes' : 'No'
    }`;

    const entry = {
      id: `demo-${Date.now()}`,
      over: config.upcomingOver,
      selection: summaryText,
      actual: 'Pending (Simulated — not submitted to server)',
      status: 'Demo Saved',
    };

    setConfirmedPrediction(entry);
    setHistory((prev) => [entry, ...prev.filter((item) => item.over !== config.upcomingOver)]);
  }

  const battingTeamObj =
    match.battingTeam === match.teams.away.shortName ? match.teams.away : match.teams.home;

  return (
    <section
      aria-labelledby="predictions-heading"
      className="space-y-5 rounded-2xl border border-slate-800/90 bg-navy-850/90 p-5 shadow-card sm:p-6"
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800/80 pb-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-emerald-400">
            Interactive Demo
          </p>
          <h2 id="predictions-heading" className="mt-1 text-lg font-bold text-white sm:text-xl">
            Predict Over {config.upcomingOver}
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            {match.title} • {battingTeamObj.shortName} {battingTeamObj.score} ({battingTeamObj.overs} ov)
          </p>
        </div>

        <span className="rounded-lg border border-amber-500/35 bg-amber-500/10 px-3 py-1 text-[11px] font-semibold text-amber-200">
          {config.deadlineLabel}
        </span>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        {/* Runs */}
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            1. Runs in Over {config.upcomingOver}
          </p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {config.runOptions.map((option) => {
              const active = selectedRuns?.id === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setSelectedRuns(option);
                    setError('');
                  }}
                  className={`rounded-xl border px-3 py-2.5 text-xs font-bold transition sm:text-sm ${
                    active
                      ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200 shadow-sm'
                      : 'border-slate-800 bg-navy-900/75 text-slate-300 hover:border-slate-700 hover:text-white'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Wickets */}
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            2. Wickets in Over {config.upcomingOver}
          </p>
          <div className="grid grid-cols-3 gap-2">
            {config.wicketOptions.map((option) => {
              const active = selectedWickets?.id === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setSelectedWickets(option);
                    setError('');
                  }}
                  className={`rounded-xl border px-3 py-2.5 text-xs font-bold transition sm:text-sm ${
                    active
                      ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200 shadow-sm'
                      : 'border-slate-800 bg-navy-900/75 text-slate-300 hover:border-slate-700 hover:text-white'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Boundary call */}
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            3. Will there be a Boundary (4 or 6)?
          </p>
          <div className="grid grid-cols-2 gap-2">
            {[
              { value: true, label: 'Yes — Boundary' },
              { value: false, label: 'No Boundary' },
            ].map((choice) => {
              const active = selectedBoundary === choice.value;
              return (
                <button
                  key={String(choice.value)}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setSelectedBoundary(choice.value);
                    setError('');
                  }}
                  className={`rounded-xl border px-3 py-2.5 text-xs font-bold transition sm:text-sm ${
                    active
                      ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200 shadow-sm'
                      : 'border-slate-800 bg-navy-900/75 text-slate-300 hover:border-slate-700 hover:text-white'
                  }`}
                >
                  {choice.label}
                </button>
              );
            })}
          </div>
        </div>

        {error && (
          <p
            role="alert"
            className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-200"
          >
            {error}
          </p>
        )}

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[11px] text-slate-400">
            Demo interaction only — real points &amp; server locking connect in Phase 6.
          </p>
          <button
            type="submit"
            className="inline-flex items-center justify-center rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-bold text-navy-950 transition hover:bg-emerald-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400"
          >
            Submit Demo Prediction
          </button>
        </div>
      </form>

      {/* Confirmation State */}
      {confirmedPrediction && (
        <div
          role="status"
          className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3.5 text-xs text-emerald-100"
        >
          <p className="font-bold text-emerald-300">
            Demo Prediction Saved Locally for Over {confirmedPrediction.over}
          </p>
          <p className="mt-1 text-slate-200">{confirmedPrediction.selection}</p>
        </div>
      )}

      {/* Previous Prediction History */}
      <div className="space-y-2.5 border-t border-slate-800/80 pt-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
            Previous Predictions (Demo)
          </h3>
          <span className="text-[11px] text-slate-400">{history.length} entries</span>
        </div>

        <div className="space-y-2">
          {history.map((item) => (
            <div
              key={item.id}
              className="flex flex-col gap-1 rounded-xl border border-slate-800 bg-navy-900/70 px-3.5 py-2.5 text-xs sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <p className="font-semibold text-white">
                  Over {item.over}: <span className="text-slate-300">{item.selection}</span>
                </p>
                <p className="mt-0.5 text-[11px] text-slate-400">{item.actual}</p>
              </div>
              <span className="w-fit shrink-0 rounded-md border border-slate-700 bg-navy-850 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-300">
                {item.status}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default OverPredictionPanel;
