import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { MOCK_MATCHES } from '../data/mockMatches.js';
import { MOCK_MATCH_DETAILS } from '../data/mockMatchDetails.js';
import ScoreboardHeader from '../components/match/ScoreboardHeader.jsx';
import RecentOversStrip from '../components/match/RecentOversStrip.jsx';
import BattingTable from '../components/match/BattingTable.jsx';
import BowlingTable from '../components/match/BowlingTable.jsx';
import CommentaryFeed from '../components/match/CommentaryFeed.jsx';
import MatchEngagementHub from '../components/match/MatchEngagementHub.jsx';
import LiveMatchCentreView from '../components/match/LiveMatchCentreView.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';

const TABS = [
  { id: 'summary', label: 'Summary' },
  { id: 'scorecard', label: 'Scorecard' },
  { id: 'commentary', label: 'Commentary' },
];

function MatchCentrePage() {
  const { matchId } = useParams();
  const [activeTab, setActiveTab] = useState('summary');

  useEffect(() => {
    setActiveTab('summary');
  }, [matchId]);

  if (matchId === 'demo') {
    return <LiveMatchCentreView matchId="demo" />;
  }

  const match = useMemo(
    () => MOCK_MATCHES.find((item) => item.id === matchId) || null,
    [matchId]
  );

  const details = match ? MOCK_MATCH_DETAILS[match.id] || null : null;

  const activeBatters = useMemo(() => {
    if (!details?.batting) return [];
    const crease = details.batting.filter(
      (b) => b.role === 'striker' || b.role === 'non_striker'
    );
    return crease.length ? crease : details.batting.slice(0, 2);
  }, [details]);

  const featuredBowlers = useMemo(() => {
    if (!details?.bowling) return [];
    const current = details.bowling.filter((b) => b.isCurrent);
    return current.length ? current : details.bowling.slice(0, 2);
  }, [details]);

  if (!match) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
        <EmptyState
          title="Match not found"
          description={`We could not find a demo match matching ID "${matchId}". Choose a match from the dashboard to explore its scoreboard and commentary.`}
          actionLabel="← Back to All Matches"
          actionTo="/"
        />
      </main>
    );
  }

  const hasDetails = Boolean(details);

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:space-y-8 sm:px-6 sm:py-10 animate-fade-in-up">
      {/* Scoreboard Header */}
      <ScoreboardHeader
        match={match}
        inningsLabel={details?.inningsLabel}
        toss={details?.toss}
      />

      {/* Recent Overs Strip */}
      {hasDetails && <RecentOversStrip recentOvers={details.recentOvers} />}

      {/* Tab Bar */}
      <div className="border-b border-slate-800/90">
        <div
          className="no-scrollbar flex items-center gap-2 overflow-x-auto"
          role="tablist"
          aria-label="Match centre sections"
        >
          {TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={`relative shrink-0 px-4 py-3 text-sm font-bold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400 ${
                  isActive
                    ? 'text-emerald-300'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {tab.label}
                {isActive && (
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
      <section aria-live="polite">
        {!hasDetails ? (
          <EmptyState
            title="Match has not started yet"
            description={`Scheduled for ${match.scheduledDate} at ${match.startTime} (${match.venue}). Scorecard, recent overs, and ball-by-ball commentary will populate once play begins.`}
            actionLabel="← Browse Active Matches"
            actionTo="/"
          />
        ) : (
          <>
            {activeTab === 'summary' && (
              <div className="space-y-6">
                <div className="grid gap-6 lg:grid-cols-2">
                  <BattingTable batters={activeBatters} title="Key Batters" />
                  <BowlingTable bowlers={featuredBowlers} title="Current Bowler" />
                </div>

                <CommentaryFeed
                  commentary={details.commentary.slice(0, 3)}
                  heading="Latest Commentary Preview"
                />

                <div className="flex justify-center">
                  <button
                    type="button"
                    onClick={() => setActiveTab('commentary')}
                    className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-5 py-2.5 text-sm font-semibold text-emerald-300 transition hover:bg-emerald-500 hover:text-navy-950"
                  >
                    View Full Ball-by-Ball Commentary ({details.commentary.length})
                  </button>
                </div>
              </div>
            )}

            {activeTab === 'scorecard' && (
              <div className="space-y-6">
                <BattingTable
                  batters={details.batting}
                  extras={details.extras}
                  title="Batting Scorecard"
                />
                <BowlingTable bowlers={details.bowling} title="Bowling Figures" />
              </div>
            )}

            {activeTab === 'commentary' && (
              <CommentaryFeed commentary={details.commentary} />
            )}
          </>
        )}
      </section>

      {/* Predictions, Leaderboard, Fan Chat & Ask AI */}
      <MatchEngagementHub match={match} />
    </main>
  );
}

export default MatchCentrePage;
