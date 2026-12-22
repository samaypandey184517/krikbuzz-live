import { useState } from 'react';

const SPEED_OPTIONS = [
  { label: 'Fast (1s)', value: 1000 },
  { label: 'Normal (3s)', value: 3000 },
  { label: 'Slow (5s)', value: 5000 },
];

const STATUS_BADGES = {
  running: 'border-emerald-500/45 bg-emerald-500/15 text-emerald-300',
  paused: 'border-amber-500/40 bg-amber-500/15 text-amber-200',
  idle: 'border-slate-700 bg-navy-900 text-slate-300',
};

function SimulatorControls({ matches = [], selectedMatchId, onSelectMatch, logs = [], onLogAction }) {
  const [simState, setSimState] = useState('idle');
  const [intervalMs, setIntervalMs] = useState(3000);

  function triggerAction(nextState, label, detail) {
    if (nextState) setSimState(nextState);
    onLogAction?.(label, detail);
  }

  return (
    <section
      aria-labelledby="simulator-heading"
      className="space-y-5 rounded-2xl border border-slate-800/90 bg-navy-850/90 p-5 shadow-card sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800/80 pb-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-emerald-400">
            Match Engine Preview
          </p>
          <h2 id="simulator-heading" className="mt-1 text-lg font-bold text-white">
            Simulator Controls (Demo)
          </h2>
        </div>

        <span
          className={`rounded-full border px-3 py-1 text-xs font-bold uppercase tracking-wider ${STATUS_BADGES[simState]}`}
        >
          {simState}
        </span>
      </div>

      {/* Match & Speed Selectors */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label
            htmlFor="sim-match-select"
            className="block text-xs font-semibold uppercase tracking-wider text-slate-300"
          >
            Target Match
          </label>
          <select
            id="sim-match-select"
            value={selectedMatchId}
            onChange={(event) => onSelectMatch(event.target.value)}
            className="w-full rounded-xl border border-slate-700/80 bg-navy-950 px-3.5 py-2.5 text-sm text-white focus:border-emerald-400 focus:outline-none"
          >
            {matches.map((match) => (
              <option key={match.id} value={match.id}>
                {match.title}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="sim-speed-select"
            className="block text-xs font-semibold uppercase tracking-wider text-slate-300"
          >
            Tick Interval
          </label>
          <select
            id="sim-speed-select"
            value={intervalMs}
            onChange={(event) => setIntervalMs(Number(event.target.value))}
            className="w-full rounded-xl border border-slate-700/80 bg-navy-950 px-3.5 py-2.5 text-sm text-white focus:border-emerald-400 focus:outline-none"
          >
            {SPEED_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Control Buttons */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <button
          type="button"
          onClick={() =>
            triggerAction('running', 'Simulator Started (Demo)', `Interval set to ${intervalMs}ms`)
          }
          className="rounded-xl bg-emerald-500 px-3 py-2.5 text-xs font-bold text-navy-950 transition hover:bg-emerald-400 sm:text-sm"
        >
          Start
        </button>

        <button
          type="button"
          onClick={() =>
            triggerAction('paused', 'Simulator Paused (Demo)', 'Waiting for admin resume')
          }
          className="rounded-xl border border-amber-500/40 bg-amber-500/15 px-3 py-2.5 text-xs font-bold text-amber-200 transition hover:bg-amber-500/25 sm:text-sm"
        >
          Pause
        </button>

        <button
          type="button"
          onClick={() =>
            triggerAction(null, 'Stepped +1 Demo Ball', 'Single delivery simulated locally')
          }
          className="rounded-xl border border-sky-500/40 bg-sky-500/15 px-3 py-2.5 text-xs font-bold text-sky-200 transition hover:bg-sky-500/25 sm:text-sm"
        >
          Step 1 Ball
        </button>

        <button
          type="button"
          onClick={() =>
            triggerAction('idle', 'Simulator Reset (Demo)', 'Demo control state reset to idle')
          }
          className="rounded-xl border border-slate-700 bg-navy-900 px-3 py-2.5 text-xs font-bold text-slate-300 transition hover:border-rose-500/40 hover:text-rose-200 sm:text-sm"
        >
          Reset
        </button>
      </div>

      {/* Recent Action Log */}
      <div className="space-y-2 border-t border-slate-800/80 pt-4">
        <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
          Demo Activity Feed
        </p>
        <div className="max-h-44 space-y-2 overflow-y-auto">
          {logs.map((entry) => (
            <div
              key={entry.id}
              className="flex items-start justify-between gap-3 rounded-xl border border-slate-800 bg-navy-900/75 px-3.5 py-2 text-xs"
            >
              <div>
                <p className="font-semibold text-white">{entry.action}</p>
                <p className="text-slate-400">{entry.detail}</p>
              </div>
              <span className="shrink-0 tabular-nums text-slate-500">{entry.time}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default SimulatorControls;
