import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { extractApiErrorMessage } from '../services/api.js';
import { adaptMatchSummaryForUi } from '../utils/matchAdapter.js';
import MatchFilters from '../components/match/MatchFilters.jsx';
import MatchCard from '../components/match/MatchCard.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';

const STATUS_TABS = [
  { id: 'all', label: 'All' },
  { id: 'live', label: 'Live' },
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'completed', label: 'Completed' },
];

const FORMAT_FILTERS = ['ALL', 'T20', 'T10', 'ODI', 'CUSTOM'];

function MatchesPage() {
  const [matches, setMatches] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [formatFilter, setFormatFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDirectory = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/matches');
      const rawMatches = res.data?.data?.matches || [];
      setMatches(rawMatches.map(adaptMatchSummaryForUi).filter(Boolean));
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Unable to load matches directory.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDirectory();
  }, [loadDirectory]);

  const filterCounts = useMemo(
    () => ({
      all: matches.length,
      live: matches.filter(
        (m) => m.status === 'live' || m.status === 'innings_break'
      ).length,
      upcoming: matches.filter((m) => m.status === 'upcoming').length,
      completed: matches.filter((m) => m.status === 'completed').length,
    }),
    [matches]
  );

  const filteredMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return matches.filter((match) => {
      if (statusFilter === 'live') {
        if (match.status !== 'live' && match.status !== 'innings_break') return false;
      } else if (statusFilter !== 'all' && match.status !== statusFilter) {
        return false;
      }

      if (formatFilter !== 'ALL' && match.format !== formatFilter) {
        return false;
      }

      if (!q) return true;
      const haystack = [
        match.title,
        match.venue,
        match.format,
        match.teams?.home?.name,
        match.teams?.home?.shortName,
        match.teams?.away?.name,
        match.teams?.away?.shortName,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [matches, searchQuery, statusFilter, formatFilter]);

  return (
    <main className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 sm:py-10 animate-fade-in-up">
      {/* Directory Header */}
      <section className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-800/90 bg-navy-850/90 p-5 shadow-card sm:flex-row sm:items-center sm:p-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-emerald-400">
            Searchable Match Directory
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-white sm:text-3xl">
            All Cricket Matches
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Filter by live status, format, or search teams and venues in real time.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={loadDirectory}
            className="rounded-xl border border-slate-700 bg-navy-900 px-4 py-2 text-xs font-semibold text-slate-200 transition hover:border-emerald-500/40 hover:text-emerald-300"
          >
            Refresh List
          </button>
          <Link
            to="/matches/demo"
            className="rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-navy-950 transition hover:bg-emerald-400"
          >
            Open Live Match Centre →
          </Link>
        </div>
      </section>

      {/* Search & Filter Toolbar */}
      <section className="space-y-4 rounded-2xl border border-slate-800/90 bg-navy-900/60 p-4 sm:p-5">
        <div className="grid gap-4 md:grid-cols-[1fr_auto] md:items-center">
          <div>
            <label htmlFor="matches-search" className="sr-only">
              Search matches by team, venue, or format
            </label>
            <input
              id="matches-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search team (IND, AUS), venue, or match title..."
              className="w-full rounded-xl border border-slate-700/80 bg-navy-950 px-4 py-2.5 text-sm text-white placeholder-slate-500 transition focus:border-emerald-400 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5" aria-label="Format filter">
            {FORMAT_FILTERS.map((fmt) => {
              const active = formatFilter === fmt;
              return (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => setFormatFilter(fmt)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
                    active
                      ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300'
                      : 'border-slate-800 bg-navy-950 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {fmt}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/80 pt-3">
          <MatchFilters
            tabs={STATUS_TABS}
            activeTab={statusFilter}
            onChange={setStatusFilter}
            counts={filterCounts}
          />
          <p className="text-xs text-slate-400">
            Showing <strong className="text-white">{filteredMatches.length}</strong> of{' '}
            <strong className="text-white">{matches.length}</strong> matches
          </p>
        </div>
      </section>

      {/* Results */}
      {loading && !matches.length ? (
        <div className="rounded-2xl border border-slate-800 bg-navy-850 p-10 text-center text-sm text-slate-300">
          Loading matches directory...
        </div>
      ) : error && !matches.length ? (
        <div className="space-y-4 rounded-2xl border border-rose-500/40 bg-rose-500/10 p-8 text-center">
          <p className="text-sm text-rose-200">{error}</p>
          <button
            type="button"
            onClick={loadDirectory}
            className="rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-navy-950"
          >
            Retry
          </button>
        </div>
      ) : filteredMatches.length > 0 ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredMatches.map((match) => (
            <MatchCard key={match.id} match={match} />
          ))}
        </div>
      ) : (
        <EmptyState
          title="No matches matched your filters"
          description="Try clearing your search query or switching back to All formats and statuses."
          actionLabel="Open Live Demo Match"
          actionTo="/matches/demo"
        />
      )}
    </main>
  );
}

export default MatchesPage;
