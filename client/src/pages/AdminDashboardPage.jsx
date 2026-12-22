import { useState } from 'react';
import { MOCK_MATCHES } from '../data/mockMatches.js';
import {
  INITIAL_MODERATION_MESSAGES,
  INITIAL_SIMULATOR_LOGS,
} from '../data/mockProfileAdmin.js';
import SimulatorControls from '../components/admin/SimulatorControls.jsx';
import ManualBallForm from '../components/admin/ManualBallForm.jsx';
import CreateMatchForm from '../components/admin/CreateMatchForm.jsx';
import ModerationTable from '../components/admin/ModerationTable.jsx';
import StatusPill from '../components/ui/StatusPill.jsx';

const ADMIN_TABS = [
  { id: 'operations', label: 'Match Operations' },
  { id: 'create', label: 'Create Match' },
  { id: 'moderation', label: 'Moderation' },
];

function AdminDashboardPage() {
  const [activeTab, setActiveTab] = useState('operations');
  const [matches, setMatches] = useState(MOCK_MATCHES);
  const [selectedMatchId, setSelectedMatchId] = useState(MOCK_MATCHES[0]?.id || '');
  const [logs, setLogs] = useState(INITIAL_SIMULATOR_LOGS);
  const [modMessages, setModMessages] = useState(INITIAL_MODERATION_MESSAGES);

  function addLog(action, detail) {
    const time = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });
    setLogs((prev) => [{ id: `log-${Date.now()}`, time, action, detail }, ...prev.slice(0, 14)]);
  }

  function handleCreateDemoMatch(newMatch) {
    setMatches((prev) => [newMatch, ...prev]);
    setSelectedMatchId(newMatch.id);
    addLog('Match Created (Demo)', `${newMatch.title} (${newMatch.format})`);
  }

  function handleToggleModeration(messageId) {
    setModMessages((prev) =>
      prev.map((msg) => (msg.id === messageId ? { ...msg, isDeleted: !msg.isDeleted } : msg))
    );
  }

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:space-y-8 sm:px-6 sm:py-10 animate-fade-in-up">
      {/* Header + Banner */}
      <div className="space-y-4">
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200">
          Admin UI Preview Mode: Controls update local React state only. Protected backend Admin
          APIs &amp; RBAC (<code className="rounded bg-navy-950 px-1.5 py-0.5">role === &quot;admin&quot;</code>)
          connect in Phases 3–7.
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-emerald-400">
              Control Room
            </p>
            <h1 className="mt-1 text-2xl font-extrabold text-white sm:text-3xl">
              Admin Match Dashboard
            </h1>
          </div>

          <div className="flex flex-wrap gap-2 text-xs">
            <span className="rounded-xl border border-slate-800 bg-navy-850 px-3 py-1.5 text-slate-300">
              Matches: <strong className="tabular-nums text-white">{matches.length}</strong>
            </span>
            <span className="rounded-xl border border-slate-800 bg-navy-850 px-3 py-1.5 text-slate-300">
              Flagged/Hidden:{' '}
              <strong className="tabular-nums text-rose-300">
                {modMessages.filter((m) => m.isDeleted).length}
              </strong>
            </span>
          </div>
        </div>
      </div>

      {/* Section Tabs */}
      <div className="border-b border-slate-800/90">
        <div
          className="no-scrollbar flex items-center gap-2 overflow-x-auto"
          role="tablist"
          aria-label="Admin dashboard sections"
        >
          {ADMIN_TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`relative shrink-0 px-4 py-3 text-sm font-bold transition ${
                  active ? 'text-emerald-300' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {tab.label}
                {active && (
                  <span
                    className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-emerald-400"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab Content */}
      {activeTab === 'operations' && (
        <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
          <SimulatorControls
            matches={matches}
            selectedMatchId={selectedMatchId}
            onSelectMatch={setSelectedMatchId}
            logs={logs}
            onLogAction={addLog}
          />
          <ManualBallForm onRecordBall={addLog} />
        </div>
      )}

      {activeTab === 'create' && (
        <div className="grid gap-6 lg:grid-cols-3 lg:items-start">
          <div className="lg:col-span-2">
            <CreateMatchForm onCreateDemoMatch={handleCreateDemoMatch} />
          </div>

          <aside className="space-y-3 rounded-2xl border border-slate-800/90 bg-navy-850/90 p-5">
            <h3 className="text-sm font-bold uppercase tracking-wider text-white">
              Current Fixtures ({matches.length})
            </h3>
            <div className="max-h-96 space-y-2.5 overflow-y-auto">
              {matches.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-slate-800 bg-navy-900/75 p-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <StatusPill status={item.status} />
                    <span className="font-semibold text-slate-400">{item.format}</span>
                  </div>
                  <p className="mt-2 font-bold text-white">{item.title}</p>
                  <p className="mt-0.5 truncate text-slate-400">{item.venue}</p>
                </div>
              ))}
            </div>
          </aside>
        </div>
      )}

      {activeTab === 'moderation' && (
        <ModerationTable messages={modMessages} onToggleDelete={handleToggleModeration} />
      )}
    </main>
  );
}

export default AdminDashboardPage;
