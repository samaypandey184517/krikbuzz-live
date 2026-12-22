function formatStrikeRate(runs, balls) {
  if (!balls) return '0.0';
  return ((runs / balls) * 100).toFixed(1);
}

function BattingTable({ batters = [], extras, title = 'Batting' }) {
  if (!batters.length) {
    return (
      <div className="rounded-2xl border border-slate-800 bg-navy-900/60 p-6 text-center text-sm text-slate-400">
        Batting scorecard is not available yet.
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
        <table className="w-full min-w-[520px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-slate-800/80 bg-navy-900/70 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <th className="px-4 py-3 sm:px-5">Batter</th>
              <th className="px-3 py-3 text-right">R</th>
              <th className="px-3 py-3 text-right">B</th>
              <th className="px-3 py-3 text-right">4s</th>
              <th className="px-3 py-3 text-right">6s</th>
              <th className="px-4 py-3 text-right sm:px-5">SR</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            {batters.map((batter) => {
              const isStriker = batter.role === 'striker';
              const isNonStriker = batter.role === 'non_striker';
              const isActive = isStriker || isNonStriker;

              return (
                <tr
                  key={batter.name}
                  className={
                    isStriker
                      ? 'bg-emerald-500/10'
                      : isNonStriker
                        ? 'bg-emerald-500/[0.04]'
                        : 'hover:bg-navy-800/50'
                  }
                >
                  <td className="px-4 py-3 sm:px-5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`font-semibold ${isActive ? 'text-white' : 'text-slate-200'}`}
                      >
                        {batter.name}
                        {isStriker && <span className="ml-0.5 text-emerald-400">*</span>}
                      </span>

                      {isStriker && (
                        <span className="rounded-md border border-emerald-500/40 bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-300">
                          Striker
                        </span>
                      )}
                      {isNonStriker && (
                        <span className="rounded-md border border-slate-700 bg-navy-900 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-300">
                          Non-striker
                        </span>
                      )}
                    </div>
                    <p
                      className={`mt-0.5 text-xs ${
                        isActive || batter.status === 'not out'
                          ? 'text-emerald-300/90'
                          : 'text-slate-400'
                      }`}
                    >
                      {batter.status}
                    </p>
                  </td>
                  <td className="px-3 py-3 text-right font-extrabold tabular-nums text-white">
                    {batter.runs}
                  </td>
                  <td className="px-3 py-3 text-right tabular-nums text-slate-300">
                    {batter.balls}
                  </td>
                  <td className="px-3 py-3 text-right tabular-nums text-slate-300">
                    {batter.fours}
                  </td>
                  <td className="px-3 py-3 text-right tabular-nums text-slate-300">
                    {batter.sixes}
                  </td>
                  <td className="px-4 py-3 text-right font-medium tabular-nums text-slate-200 sm:px-5">
                    {formatStrikeRate(batter.runs, batter.balls)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {extras && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 bg-navy-900/50 px-4 py-3 text-xs text-slate-300 sm:px-5">
          <span className="font-semibold text-slate-200">Extras</span>
          <span className="tabular-nums">
            <strong className="text-white">{extras.total}</strong>{' '}
            <span className="text-slate-400">
              (wd {extras.wides}, nb {extras.noBalls}, b {extras.byes}, lb {extras.legByes})
            </span>
          </span>
        </div>
      )}
    </div>
  );
}

export default BattingTable;
