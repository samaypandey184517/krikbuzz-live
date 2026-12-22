import { useState } from 'react';

const RUN_CHOICES = [0, 1, 2, 3, 4, 6];
const EXTRA_TYPES = ['none', 'wide', 'noball', 'bye', 'legbye'];
const WICKET_KINDS = ['bowled', 'caught', 'lbw', 'runout', 'stumped'];

function ManualBallForm({ onRecordBall }) {
  const [runsBat, setRunsBat] = useState(0);
  const [extraType, setExtraType] = useState('none');
  const [isWicket, setIsWicket] = useState(false);
  const [wicketKind, setWicketKind] = useState('caught');
  const [commentary, setCommentary] = useState('');
  const [notice, setNotice] = useState('');

  function handleSubmit(event) {
    event.preventDefault();

    const parts = [`${runsBat} run${runsBat === 1 ? '' : 's'}`];
    if (extraType !== 'none') parts.push(`extra: ${extraType}`);
    if (isWicket) parts.push(`WICKET (${wicketKind})`);
    if (commentary.trim()) parts.push(`"${commentary.trim()}"`);

    const summary = parts.join(' • ');
    onRecordBall?.('Manual Ball Recorded (Demo)', summary);
    setNotice(`Demo ball logged locally: ${summary}`);
    setCommentary('');
  }

  return (
    <section
      aria-labelledby="manual-ball-heading"
      className="space-y-5 rounded-2xl border border-slate-800/90 bg-navy-850/90 p-5 shadow-card sm:p-6"
    >
      <div className="border-b border-slate-800/80 pb-4">
        <p className="text-xs font-semibold uppercase tracking-widest text-emerald-400">
          Scorer Override
        </p>
        <h2 id="manual-ball-heading" className="mt-1 text-lg font-bold text-white">
          Manual Ball Input (Demo)
        </h2>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Runs off the bat */}
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            Runs Scored
          </p>
          <div className="grid grid-cols-6 gap-2">
            {RUN_CHOICES.map((run) => {
              const active = runsBat === run;
              return (
                <button
                  key={run}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setRunsBat(run)}
                  className={`rounded-xl border py-2 text-sm font-extrabold tabular-nums transition ${
                    active
                      ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                      : 'border-slate-800 bg-navy-900/75 text-slate-300 hover:border-slate-700 hover:text-white'
                  }`}
                >
                  {run}
                </button>
              );
            })}
          </div>
        </div>

        {/* Extra + Wicket */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label
              htmlFor="manual-extra-type"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-300"
            >
              Extras
            </label>
            <select
              id="manual-extra-type"
              value={extraType}
              onChange={(event) => setExtraType(event.target.value)}
              className="w-full rounded-xl border border-slate-700/80 bg-navy-950 px-3.5 py-2.5 text-sm text-white focus:border-emerald-400 focus:outline-none"
            >
              {EXTRA_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type === 'none' ? 'No Extra' : type.toUpperCase()}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="manual-wicket-kind"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-300"
            >
              Wicket
            </label>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                aria-pressed={isWicket}
                onClick={() => setIsWicket((prev) => !prev)}
                className={`shrink-0 rounded-xl border px-3.5 py-2.5 text-xs font-bold uppercase tracking-wider transition ${
                  isWicket
                    ? 'border-rose-500/60 bg-rose-500/20 text-rose-200'
                    : 'border-slate-700/80 bg-navy-900 text-slate-300 hover:text-white'
                }`}
              >
                {isWicket ? 'Wicket: Yes' : 'No Wicket'}
              </button>

              <select
                id="manual-wicket-kind"
                value={wicketKind}
                disabled={!isWicket}
                onChange={(event) => setWicketKind(event.target.value)}
                className="w-full rounded-xl border border-slate-700/80 bg-navy-950 px-3 py-2.5 text-sm text-white disabled:opacity-45 focus:border-emerald-400 focus:outline-none"
              >
                {WICKET_KINDS.map((kind) => (
                  <option key={kind} value={kind}>
                    {kind}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Optional commentary */}
        <div className="space-y-1.5">
          <label
            htmlFor="manual-ball-commentary"
            className="block text-xs font-semibold uppercase tracking-wider text-slate-300"
          >
            Commentary Note (Optional)
          </label>
          <input
            id="manual-ball-commentary"
            type="text"
            value={commentary}
            onChange={(event) => setCommentary(event.target.value)}
            placeholder="e.g. Driven crisply past extra cover for four."
            className="w-full rounded-xl border border-slate-700/80 bg-navy-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-emerald-400 focus:outline-none"
          />
        </div>

        {notice && (
          <div
            role="status"
            className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2.5 text-xs font-medium text-emerald-200"
          >
            {notice}
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            className="rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-bold text-navy-950 transition hover:bg-emerald-400"
          >
            Record Demo Ball
          </button>
        </div>
      </form>
    </section>
  );
}

export default ManualBallForm;
