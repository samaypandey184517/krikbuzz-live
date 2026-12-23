import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api.js';
import { MATCH_FILTER_TABS, MOCK_HIGHLIGHTS, MOCK_MATCHES } from '../data/mockMatches.js';
import HeroLiveMatch from '../components/match/HeroLiveMatch.jsx';
import MatchFilters from '../components/match/MatchFilters.jsx';
import MatchCard from '../components/match/MatchCard.jsx';
import LiveHighlights from '../components/match/LiveHighlights.jsx';
import UpcomingFixtures from '../components/match/UpcomingFixtures.jsx';

function HomePage() {
  const [activeFilter, setActiveFilter] = useState('all');
  const [liveDemoMatch, setLiveDemoMatch] = useState(null);

  useEffect(() => {
    let active = true;
    api
      .get('/matches')
      .then((res) => {
        if (!active) return;
        const found = res.data?.data?.matches?.find((m) => m.id === 'demo');
        if (found) setLiveDemoMatch(found);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const featuredMatch = useMemo(
    () => MOCK_MATCHES.find((match) => match.isFeatured) || MOCK_MATCHES[0],
    []
  );

  const filterCounts = useMemo(
    () => ({
      all: MOCK_MATCHES.length,
      live: MOCK_MATCHES.filter(
        (match) => match.status === 'live' || match.status === 'innings_break'
      ).length,
      upcoming: MOCK_MATCHES.filter((match) => match.status === 'upcoming').length,
      completed: MOCK_MATCHES.filter((match) => match.status === 'completed').length,
    }),
    []
  );

  const filteredMatches = useMemo(() => {
    if (activeFilter === 'all') return MOCK_MATCHES;
    if (activeFilter === 'live') {
      return MOCK_MATCHES.filter(
        (match) => match.status === 'live' || match.status === 'innings_break'
      );
    }
    return MOCK_MATCHES.filter((match) => match.status === activeFilter);
  }, [activeFilter]);

  const upcomingFixtures = useMemo(
    () => MOCK_MATCHES.filter((match) => match.status === 'upcoming'),
    []
  );

  return (
    <main className="mx-auto max-w-7xl space-y-12 px-4 py-8 sm:px-6 sm:py-10">
      {/* Optional Live Backend Simulator Strip (when backend is online) */}
      {liveDemoMatch && (
        <section className="flex flex-col justify-between gap-4 rounded-2xl border border-emerald-500/35 bg-emerald-500/10 p-4 sm:flex-row sm:items-center sm:px-6">
          <div className="space-y-1">
            <p className="text-xs font-bold uppercase tracking-widest text-emerald-300">
              Live WebSocket Simulator Active • Seq #{liveDemoMatch.latestSeq}
            </p>
            <p className="text-sm font-bold text-white sm:text-base">
              {liveDemoMatch.title} — {liveDemoMatch.score?.battingTeam}{' '}
              {liveDemoMatch.score?.runs}/{liveDemoMatch.score?.wickets} (
              {liveDemoMatch.score?.overs} ov)
            </p>
          </div>
          <Link
            to="/matches/demo"
            className="inline-flex shrink-0 items-center justify-center rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-bold text-navy-950 transition hover:bg-emerald-400 sm:text-sm"
          >
            Open Live WS Stream →
          </Link>
        </section>
      )}

      {/* Hero Featured Live Match */}
      <HeroLiveMatch match={featuredMatch} />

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

          <MatchFilters
            tabs={MATCH_FILTER_TABS}
            activeTab={activeFilter}
            onChange={setActiveFilter}
            counts={filterCounts}
          />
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
      <LiveHighlights highlights={MOCK_HIGHLIGHTS} />

      {/* Upcoming Fixtures */}
      <UpcomingFixtures fixtures={upcomingFixtures} />
    </main>
  );
}

export default HomePage;
