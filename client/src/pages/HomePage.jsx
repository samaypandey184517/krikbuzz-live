import { useCallback, useEffect, useMemo, useState } from 'react';
import api, { extractApiErrorMessage } from '../services/api.js';
import { adaptMatchSummaryForUi } from '../utils/matchAdapter.js';
import HeroLiveMatch from '../components/match/HeroLiveMatch.jsx';
import MatchFilters from '../components/match/MatchFilters.jsx';
import MatchCard from '../components/match/MatchCard.jsx';
import LiveHighlights from '../components/match/LiveHighlights.jsx';
import UpcomingFixtures from '../components/match/UpcomingFixtures.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';

const MATCH_FILTER_TABS = [
  { id: 'all', label: 'All Matches' },
  { id: 'live', label: 'Live' },
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'completed', label: 'Completed' },
];

function buildHighlightsFromBalls(balls = [], match) {
  if (!balls.length || !match) return [];
  const notable = [...balls]
    .reverse()
    .filter((b) => b.wicket || b.runsBat === 4 || b.runsBat === 6 || b.isBoundary)
    .slice(0, 4);

  return notable.map((b) => {
    const type = b.wicket ? 'wicket' : b.runsBat === 6 ? 'six' : 'four';
    const badge = b.wicket ? 'W' : String(b.runsBat || b.runs || 4);
    const title = b.wicket
      ? `Wicket! ${b.batter} dismissed by ${b.bowler}`
      : b.runsBat === 6
        ? `Maximum! ${b.batter} clears the ropes`
        : `Boundary! ${b.batter} finds the fence`;

    return {
      id: `hl-${b.seq}`,
      matchId: match.id,
      matchLabel: match.title,
      over: b.displayOver || `${b.over}.${b.ballNumber}`,
      type,
      badge,
      title,
      commentary: b.aiCommentary || b.commentary,
    };
  });
}

function HomePage() {
  const [activeFilter, setActiveFilter] = useState('all');
  const [matches, setMatches] = useState([]);
  const [highlights, setHighlights] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadMatches = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/matches');
      const rawMatches = res.data?.data?.matches || [];
      const adapted = rawMatches.map(adaptMatchSummaryForUi).filter(Boolean);
      setMatches(adapted);

      const primary =
        adapted.find((m) => m.id === 'demo') ||
        adapted.find((m) => m.status === 'live') ||
        adapted[0];

      if (primary) {
        const since = Math.max(0, (primary.latestSeq || 0) - 40);
        try {
          const ballsRes = await api.get(`/matches/${primary.id}/balls`, {
            params: { since, limit: 60 },
          });
          const recentBalls = ballsRes.data?.data?.balls || [];
          const latestSix = [...recentBalls]
            .slice(-6)
            .map((b) =>
              b.wicket ? 'W' : b.extrasType === 'wide' ? 'Wd' : b.extrasType === 'noball' ? 'Nb' : String(b.runs ?? 0)
            );
          setMatches((prev) =>
            prev.map((m) => (m.id === primary.id ? { ...m, recentBalls: latestSix } : m))
          );
          setHighlights(buildHighlightsFromBalls(recentBalls, primary));
        } catch {
          setHighlights([]);
        }
      } else {
        setHighlights([]);
      }
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Unable to load matches from backend API.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMatches();
  }, [loadMatches]);

  const featuredMatch = useMemo(
    () => matches.find((match) => match.isFeatured) || matches[0] || null,
    [matches]
  );

  const filterCounts = useMemo(
    () => ({
      all: matches.length,
      live: matches.filter(
        (match) => match.status === 'live' || match.status === 'innings_break'
      ).length,
      upcoming: matches.filter((match) => match.status === 'upcoming').length,
      completed: matches.filter((match) => match.status === 'completed').length,
    }),
    [matches]
  );

  const filteredMatches = useMemo(() => {
    if (activeFilter === 'all') return matches;
    if (activeFilter === 'live') {
      return matches.filter(
        (match) => match.status === 'live' || match.status === 'innings_break'
      );
    }
    return matches.filter((match) => match.status === activeFilter);
  }, [matches, activeFilter]);

  const upcomingFixtures = useMemo(
    () => matches.filter((match) => match.status === 'upcoming'),
    [matches]
  );

  if (loading && !matches.length) {
    return (
      <main className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-slate-800 bg-navy-850/90 p-12 text-center text-sm text-slate-300">
          <span
            className="h-6 w-6 animate-spin rounded-full border-2 border-emerald-400 border-t-transparent"
            aria-hidden="true"
          />
          <span>Loading live matches from Krikbuzz backend...</span>
        </div>
      </main>
    );
  }

  if (error && !matches.length) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
        <div className="space-y-4 rounded-2xl border border-rose-500/40 bg-rose-500/10 p-8 text-center">
          <h1 className="text-lg font-bold text-white">Unable to Load Matches</h1>
          <p className="text-sm text-rose-200">{error}</p>
          <button
            type="button"
            onClick={loadMatches}
            className="rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-bold text-navy-950 transition hover:bg-emerald-400"
          >
            Retry
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-7xl space-y-12 px-4 py-8 sm:px-6 sm:py-10">
      {/* Hero Featured Live Match */}
      {featuredMatch ? (
        <HeroLiveMatch match={featuredMatch} />
      ) : (
        <EmptyState
          title="No matches available yet"
          description="Start the backend simulator or create a match to stream live cricket updates."
        />
      )}

      {/* Match Categories + Cards Grid */}
      <section aria-labelledby="matches-heading" className="space-y-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-emerald-400">
              Match Centre
            </p>
            <h2 id="matches-heading" className="mt-1 text-xl font-bold text-white sm:text-2xl">
              Explore Cricket Matches
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <MatchFilters
              tabs={MATCH_FILTER_TABS}
              activeTab={activeFilter}
              onChange={setActiveFilter}
              counts={filterCounts}
            />
            <button
              type="button"
              onClick={loadMatches}
              className="rounded-xl border border-slate-700/80 bg-navy-900 px-3 py-2 text-xs font-semibold text-slate-300 transition hover:border-emerald-500/40 hover:text-emerald-300"
            >
              Refresh
            </button>
          </div>
        </div>

        {filteredMatches.length > 0 ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredMatches.map((match) => (
              <MatchCard key={match.id} match={match} />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-slate-800 bg-navy-900/70 p-10 text-center text-sm text-slate-400">
            No matches found in this category right now.
          </div>
        )}
      </section>

      {/* Live Match Highlights */}
      {highlights.length > 0 && <LiveHighlights highlights={highlights} />}

      {/* Upcoming Fixtures */}
      <UpcomingFixtures fixtures={upcomingFixtures} />
    </main>
  );
}

export default HomePage;
