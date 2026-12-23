import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { extractApiErrorMessage } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { adaptMatchSummaryForUi } from '../utils/matchAdapter.js';
import StatusPill from '../components/ui/StatusPill.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';

function formatDateTime(value) {
  if (!value) return 'Never';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Never';
  return date.toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function AdminDashboardPage() {
  const { user, authLoading, isAuthenticated, isAdmin } = useAuth();
  const [verifiedAdmin, setVerifiedAdmin] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [matches, setMatches] = useState([]);
  const [chatMessages, setChatMessages] = useState([]);
  const [users, setUsers] = useState([]);
  const [userSearch, setUserSearch] = useState('');
  const [loadingData, setLoadingData] = useState(false);
  const [simulatingId, setSimulatingId] = useState('');
  const [simResult, setSimResult] = useState('');
  const [error, setError] = useState('');

  const loadAdminOverview = useCallback(async () => {
    if (!isAuthenticated || !isAdmin) return;
    setVerifying(true);
    setLoadingData(true);
    setError('');
    try {
      await api.get('/auth/admin-check');
      setVerifiedAdmin(true);

      const [matchesRes, chatRes, usersRes] = await Promise.all([
        api.get('/matches'),
        api.get('/matches/demo/chat', { params: { limit: 30 } }).catch(() => null),
        api.get('/auth/users', { params: { limit: 150 } }).catch(() => null),
      ]);

      const rawMatches = matchesRes.data?.data?.matches || [];
      setMatches(rawMatches.map(adaptMatchSummaryForUi).filter(Boolean));
      setChatMessages(chatRes?.data?.data?.messages || []);
      setUsers(usersRes?.data?.data?.users || []);
    } catch (err) {
      setVerifiedAdmin(false);
      setError(extractApiErrorMessage(err, 'Admin verification failed.'));
    } finally {
      setVerifying(false);
      setLoadingData(false);
    }
  }, [isAuthenticated, isAdmin]);

  async function handleSimulateBall(matchId) {
    setSimulatingId(matchId);
    setSimResult('');
    setError('');
    try {
      const res = await api.post(`/matches/${matchId}/simulate`, {});
      const ball = res.data?.ball;
      if (ball) {
        setSimResult(
          `Simulated ${matchId} seq #${ball.seq} (${ball.displayOver}): ${ball.commentary}`
        );
      }
      await loadAdminOverview();
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Failed to simulate delivery.'));
    } finally {
      setSimulatingId('');
    }
  }

  useEffect(() => {
    loadAdminOverview();
  }, [loadAdminOverview]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        String(u.name || '').toLowerCase().includes(q) ||
        String(u.email || '').toLowerCase().includes(q) ||
        String(u.role || '').toLowerCase().includes(q)
    );
  }, [users, userSearch]);

  if (authLoading || verifying) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
        <div className="rounded-2xl border border-slate-800 bg-navy-850 p-8 text-center text-sm text-slate-300">
          Verifying administrator permissions...
        </div>
      </main>
    );
  }

  if (!isAuthenticated) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <EmptyState
          title="Administrator Login Required"
          description="Sign in with an authorized administrator account to inspect live match operations."
          actionLabel="Go to Login"
          actionTo="/login"
        />
      </main>
    );
  }

  if (!isAdmin || (!verifiedAdmin && error)) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <div className="space-y-4 rounded-2xl border border-rose-500/40 bg-rose-500/10 p-8 text-center">
          <h1 className="text-xl font-bold text-white">403 — Admin Access Required</h1>
          <p className="text-sm text-rose-200">
            {error ||
              `Signed in as ${user?.email} (${user?.role}). Only administrator accounts can open this control panel.`}
          </p>
          <Link
            to="/"
            className="inline-flex rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-navy-950"
          >
            ← Back to Dashboard
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:space-y-8 sm:px-6 sm:py-10 animate-fade-in-up">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-emerald-400">
            RBAC Verified Control Room
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-white sm:text-3xl">
            Admin Match Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Signed in as administrator <strong className="text-slate-200">{user?.email}</strong>
          </p>
        </div>

        <button
          type="button"
          onClick={loadAdminOverview}
          className="w-fit rounded-xl border border-slate-700 bg-navy-900 px-4 py-2 text-xs font-semibold text-slate-200 transition hover:border-emerald-500/40 hover:text-emerald-300"
        >
          Refresh Data
        </button>
      </div>

      {simResult && (
        <div
          role="status"
          className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-xs font-medium text-emerald-200"
        >
          {simResult}
        </div>
      )}

      {loadingData ? (
        <div className="rounded-2xl border border-slate-800 bg-navy-850 p-8 text-center text-sm text-slate-300">
          Loading live backend telemetry...
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
          {/* Active Matches Overview */}
          <section className="space-y-4 rounded-2xl border border-slate-800/90 bg-navy-850/90 p-5 shadow-card sm:p-6">
            <h2 className="text-lg font-bold text-white">Active Backend Matches</h2>
            {matches.length === 0 ? (
              <EmptyState title="No matches found" description="No matches exist in MongoDB yet." />
            ) : (
              <div className="space-y-3">
                {matches.map((match) => (
                  <div
                    key={match.id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-slate-800 bg-navy-900/75 p-4 sm:flex-row sm:items-center"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <StatusPill status={match.status} />
                        <span className="text-xs font-semibold text-slate-400">{match.format}</span>
                      </div>
                      <h3 className="mt-1.5 text-sm font-bold text-white">{match.title}</h3>
                      <p className="mt-0.5 text-xs text-slate-400">{match.statusNote}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        disabled={simulatingId === match.id}
                        onClick={() => handleSimulateBall(match.id)}
                        className="rounded-xl border border-emerald-500/45 bg-emerald-500/15 px-3 py-2 text-xs font-bold text-emerald-300 transition hover:bg-emerald-500 hover:text-navy-950 disabled:opacity-50"
                      >
                        {simulatingId === match.id ? 'Simulating...' : 'Simulate Ball'}
                      </button>
                      <Link
                        to={`/matches/${match.id}`}
                        className="rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-bold text-navy-950 transition hover:bg-emerald-400"
                      >
                        Open Stream →
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Recent Moderated Chat Audit */}
          <section className="space-y-4 rounded-2xl border border-slate-800/90 bg-navy-850/90 p-5 shadow-card sm:p-6">
            <h2 className="text-lg font-bold text-white">Recent Approved Chat (Demo Match)</h2>
            {chatMessages.length === 0 ? (
              <EmptyState
                title="No chat messages yet"
                description="Approved fan chat messages from MongoDB will appear here."
              />
            ) : (
              <div className="max-h-96 space-y-2.5 overflow-y-auto">
                {chatMessages.map((msg) => (
                  <div
                    key={msg.id || msg._id}
                    className="rounded-xl border border-slate-800 bg-navy-900/75 p-3 text-xs"
                  >
                    <div className="flex items-center justify-between text-slate-400">
                      <span className="font-bold text-white">{msg.username}</span>
                      <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold uppercase text-emerald-300">
                        {msg.moderationStatus || 'approved'}
                      </span>
                    </div>
                    <p className="mt-1 text-slate-200">{msg.text || msg.message}</p>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Registered Users & Login Activity (Admin Only) */}
          <section className="space-y-4 rounded-2xl border border-slate-800/90 bg-navy-850/90 p-5 shadow-card sm:p-6 lg:col-span-2">
            <div className="flex flex-col gap-3 border-b border-slate-800/80 pb-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-lg font-bold text-white">
                  Registered Users &amp; Login Activity
                </h2>
                <p className="mt-0.5 text-xs text-slate-400">
                  Total accounts: <strong className="text-white">{users.length}</strong> • Fans:{' '}
                  <strong className="text-emerald-300">
                    {users.filter((u) => u.role === 'fan').length}
                  </strong>{' '}
                  • Admins:{' '}
                  <strong className="text-amber-300">
                    {users.filter((u) => u.role === 'admin').length}
                  </strong>
                </p>
              </div>

              <div className="w-full sm:w-64">
                <label htmlFor="admin-user-search" className="sr-only">
                  Search users by name or email
                </label>
                <input
                  id="admin-user-search"
                  type="search"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Search name or email..."
                  className="w-full rounded-xl border border-slate-700/80 bg-navy-950 px-3.5 py-2 text-xs text-white placeholder-slate-500 focus:border-emerald-400 focus:outline-none"
                />
              </div>
            </div>

            {filteredUsers.length === 0 ? (
              <EmptyState
                title="No users found"
                description="No registered users match this filter yet."
              />
            ) : (
              <>
                {/* Desktop & Tablet Table */}
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-800/80 bg-navy-900/70 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        <th className="px-4 py-3">Name</th>
                        <th className="px-3 py-3">Email</th>
                        <th className="px-3 py-3">Role</th>
                        <th className="px-3 py-3 text-right">Logins</th>
                        <th className="px-3 py-3">Signed Up</th>
                        <th className="px-4 py-3">Last Login</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {filteredUsers.map((u) => (
                        <tr key={u.id} className="hover:bg-navy-800/40">
                          <td className="px-4 py-3 font-semibold text-white">{u.name}</td>
                          <td className="px-3 py-3 text-slate-300">{u.email}</td>
                          <td className="px-3 py-3">
                            <span
                              className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                                u.role === 'admin'
                                  ? 'bg-amber-500/20 text-amber-200'
                                  : 'bg-emerald-500/15 text-emerald-300'
                              }`}
                            >
                              {u.role}
                            </span>
                          </td>
                          <td className="px-3 py-3 text-right font-bold tabular-nums text-emerald-300">
                            {u.loginCount ?? 0}
                          </td>
                          <td className="px-3 py-3 tabular-nums text-slate-400">
                            {formatDateTime(u.createdAt)}
                          </td>
                          <td className="px-4 py-3 tabular-nums text-slate-300">
                            {formatDateTime(u.lastLoginAt)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Cards */}
                <div className="space-y-2.5 md:hidden">
                  {filteredUsers.map((u) => (
                    <div
                      key={u.id}
                      className="rounded-xl border border-slate-800 bg-navy-900/75 p-3.5 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-white">{u.name}</span>
                        <span
                          className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                            u.role === 'admin'
                              ? 'bg-amber-500/20 text-amber-200'
                              : 'bg-emerald-500/15 text-emerald-300'
                          }`}
                        >
                          {u.role}
                        </span>
                      </div>
                      <p className="mt-1 truncate text-slate-300">{u.email}</p>
                      <div className="mt-2 flex flex-wrap justify-between gap-2 text-[11px] text-slate-400">
                        <span>Logins: {u.loginCount ?? 0}</span>
                        <span>Last: {formatDateTime(u.lastLoginAt)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </section>
        </div>
      )}
    </main>
  );
}

export default AdminDashboardPage;
