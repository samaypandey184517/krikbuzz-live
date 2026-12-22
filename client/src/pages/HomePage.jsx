import { useMemo } from 'react';
import { MOCK_HIGHLIGHTS, MOCK_MATCHES } from '../data/mockMatches.js';
import HeroLiveMatch from '../components/match/HeroLiveMatch.jsx';
import MatchesExplorer from '../components/match/MatchesExplorer.jsx';
import LiveHighlights from '../components/match/LiveHighlights.jsx';
import UpcomingFixtures from '../components/match/UpcomingFixtures.jsx';

function HomePage() {
  const featuredMatch = useMemo(
    () => MOCK_MATCHES.find((match) => match.isFeatured) || MOCK_MATCHES[0],
    []
  );

  const upcomingFixtures = useMemo(
    () => MOCK_MATCHES.filter((match) => match.status === 'upcoming'),
    []
  );

  return (
    <main className="mx-auto max-w-7xl space-y-12 px-4 py-8 sm:px-6 sm:py-10">
      {/* Hero Featured Live Match */}
      <HeroLiveMatch match={featuredMatch} />

      {/* Match Categories + Cards Grid */}
      <MatchesExplorer />

      {/* Live Match Highlights */}
      <LiveHighlights highlights={MOCK_HIGHLIGHTS} />

      {/* Upcoming Fixtures */}
      <UpcomingFixtures fixtures={upcomingFixtures} />
    </main>
  );
}

export default HomePage;
