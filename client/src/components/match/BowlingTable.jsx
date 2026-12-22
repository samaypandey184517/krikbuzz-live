function oversStringToDecimal(oversStr) {
  const [wholePart = '0', ballPart = '0'] = String(oversStr || '0.0').split('.');
  const completedOvers = Number(wholePart) || 0;
  const extraBalls = Number(ballPart) || 0;
  return completedOvers + extraBalls / 6;
}

function formatEconomy(runs, oversStr) {
  const totalOvers = oversStringToDecimal(oversStr);
  if (totalOvers <= 0) return '0.00';
  return (runs / totalOvers).toFixed(2);
}

function BowlingTable({ bowlers = [], title = 'Bowling' }) {
  if (!bowlers.length) {
    return (
      <div className="rounded-2xl border border-slate-800 bg-navy-900/60 p-6 text-center text-sm text-slate-400">
        Bowling scorecard is not available yet.
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-800/90 bg-navy-850/90">
      <div className="flex items-center justify-between border-b border-slate-800/80 px-4 py-3 sm:px-5">
        <h3 className="text-sm font-bold uppercase tracking-wider text-white">{title}</h3>
        <span className="text-xs text-slate-400">Simulated stats</span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[480px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-slate-800/80 bg-navy-900/70 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <th className="px-4 py-3 sm:px-5">Bowler</th>
              <th className="px-3 py-3 text-right">O</th>
              <th className="px-3 py-3 text-right">M</th>
              <th className="px-3 py-3 text-right">R</th>
              <th className="px-3 py-3 text-right">W</th>
              <th className="px-4 py-3 text-right sm:px-5">Econ</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            {bowlers.map((bowler) => (
              <tr
                key={bowler.name}
                className={
                  bowler.isCurrent ? 'bg-emerald-500/10' : 'hover:bg-navy-800/50'
                }
              >
                <td className="px-4 py-3 sm:px-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`font-semibold ${bowler.isCurrent ? 'text-white' : 'text-slate-200'}`}
                    >
                      {bowler.name}
                    </span>
                    {bowler.isCurrent && (
                      <span className="rounded-md border border-emerald-500/40 bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-300">
                        Bowling
                      </span>
                    )}
                  </div>
                </td>
                <td className="px-3 py-3 text-right tabular-nums text-slate-300">
                  {bowler.overs}
                </td>
                <td className="px-3 py-3 text-right tabular-nums text-slate-300">
                  {bowler.maidens}
                </td>
                <td className="px-3 py-3 text-right tabular-nums text-slate-300">
                  {bowler.runs}
                </td>
                <td className="px-3 py-3 text-right font-extrabold tabular-nums text-emerald-300">
                  {bowler.wickets}
                </td>
                <td className="px-4 py-3 text-right font-medium tabular-nums text-slate-200 sm:px-5">
                  {formatEconomy(bowler.runs, bowler.overs)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default BowlingTable;
