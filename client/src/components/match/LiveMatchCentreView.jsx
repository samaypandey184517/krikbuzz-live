import { useMemo, useState } from 'react';
import useMatchWebSocket from '../../hooks/useMatchWebSocket.js';
import { formatBallForFeed, mapInningsScorecard } from '../../utils/matchAdapter.js';
import ConnectionBadge from '../ui/ConnectionBadge.jsx';
import EmptyState from '../ui/EmptyState.jsx';
import ScoreboardHeader from './ScoreboardHeader.jsx';
import RecentOversStrip from './RecentOversStrip.jsx';
import BattingTable from './BattingTable.jsx';
import BowlingTable from './BowlingTable.jsx';
import CommentaryFeed from './CommentaryFeed.jsx';
import MatchEngagementHub from './MatchEngagementHub.jsx';

const TABS = [
  { id: 'summary', label: 'Summary' },
  { id: 'scorecard', label: 'Scorecard' },
  { id: 'commentary', label: 'Commentary' },
];

function LiveMatchCentreView({ matchId }) {
  const [activeTab, setActiveTab] = useState('summary');

  const {
    connectionStatus,
    reconnectAttempt,
    matchDoc,
    loadingInitial,
    wsError,
    lastSeq,
    balls,
    scoreboard,
    matchStatus,
    matchCycle,
    target,
    result,
    latestChatEvent,
    latestSettlementEvent,
    retry,
  } = useMatchWebSocket({ matchId, enabled: true });

  const headerMatch = useMemo(() => {
    if (!matchDoc) return null;
    const homeShort = matchDoc.teams?.home?.shortName || 'HOME';
    const awayShort = matchDoc.teams?.away?.shortName || 'AWAY';

    const inn1 = matchDoc.innings?.[0];
    const inn2 = matchDoc.innings?.[1];
    const activeBatting = scoreboard?.battingTeam || inn2?.battingTeam || inn1?.battingTeam;

    const resolveTeamScore = (shortName) => {
      if (scoreboard && scoreboard.battingTeam === shortName) {
        return {
          score: `${scoreboard.runs}/${scoreboard.wickets}`,
          overs: scoreboard.overs,
        };
      }
      const matchInn = [inn1, inn2].find((inn) => inn?.battingTeam === shortName);
      if (matchInn) {
        return {
          score: `${matchInn.runs}/${matchInn.wickets}`,
          overs: `${Math.floor((matchInn.legalBalls || 0) / 6)}.${(matchInn.legalBalls || 0) % 6}`,
        };
      }
      return { score: 'Yet to bat', overs: '0.0' };
    };

    const homeScore = resolveTeamScore(homeShort);
    const awayScore = resolveTeamScore(awayShort);

    return {
      id: matchDoc.id || matchId,
      title: matchDoc.title,
      series: matchDoc.isDemo
        ? `Live WebSocket Simulator • Cycle #${matchCycle}`
        : matchDoc.format || 'Match Centre',
      format: matchDoc.format,
      venue: matchDoc.venue,
      isDemo: Boolean(matchDoc.isDemo),
      status: matchStatus === 'scheduled' ? 'upcoming' : matchStatus,
      battingTeam: activeBatting,
      crr: scoreboard?.crr ?? scoreboard?.runRate ?? 0,
      rrr: scoreboard?.rrr ?? null,
      target: target ?? scoreboard?.target ?? null,
      result,
      statusNote:
        result ||
        (matchStatus === 'innings_break'
          ? `Innings Break — Target ${target}`
          : `${activeBatting} ${scoreboard?.runs ?? 0}/${scoreboard?.wickets ?? 0} (${scoreboard?.overs ?? '0.0'} ov) • Live`),
      teams: {
        home: {
          name: matchDoc.teams?.home?.name || homeShort,
          shortName: homeShort,
          accent: '#38bdf8',
          ...homeScore,
        },
        away: {
          name: matchDoc.teams?.away?.name || awayShort,
          shortName: awayShort,
          accent: '#facc15',
          ...awayScore,
        },
      },
    };
  }, [matchDoc, matchId, matchCycle, matchStatus, scoreboard, target, result, lastSeq]);

  const currentInningsObj = useMemo(() => {
    const inningsList = Array.isArray(matchDoc?.innings) ? matchDoc.innings : [];
    const currentNum = matchDoc?.currentInnings || 1;
    return (
      inningsList.find((inn) => inn.inningsNumber === currentNum) ||
      inningsList[inningsList.length - 1] ||
      null
    );
  }, [matchDoc]);

  const scorecard = useMemo(() => mapInningsScorecard(currentInningsObj), [currentInningsObj]);

  const activeBatters = useMemo(() => {
    const crease = scorecard.batting.filter(
      (b) => b.role === 'striker' || b.role === 'non_striker'
    );
    return crease.length ? crease : scorecard.batting.slice(0, 2);
  }, [scorecard]);

  const currentBowlers = useMemo(() => {
    const current = scorecard.bowling.filter((b) => b.isCurrent);
    return current.length ? current : scorecard.bowling.slice(0, 2);
  }, [scorecard]);

  const recentOvers = useMemo(() => {
    if (!balls.length) return [];
    const byOver = new Map();
    for (const ball of balls.slice(0, 18)) {
      const overNum = (ball.over ?? 0) + 1;
      if (!byOver.has(overNum)) byOver.set(overNum, []);
      byOver.get(overNum).unshift(ball.badge || String(ball.runs ?? 0));
    }
    return Array.from(byOver.entries()).map(([over, overBalls]) => ({
      over,
      balls: overBalls,
    }));
  }, [balls]);

  const feedItems = useMemo(() => balls.map(formatBallForFeed), [balls]);

  if (loadingInitial) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-16 sm:px-6">
        <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-slate-800 bg-navy-850 p-10 text-center text-sm text-slate-300">
          <span
            className="h-6 w-6 animate-spin rounded-full border-2 border-emerald-400 border-t-transparent"
            aria-hidden="true"
          />
          <span>Connecting to live backend match stream...</span>
        </div>
      </main>
    );
  }

  if (wsError && !headerMatch) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
        <div className="space-y-4 rounded-2xl border border-rose-500/40 bg-rose-500/10 p-8 text-center">
          <h1 className="text-lg font-bold text-white">Live Match Stream Unavailable</h1>
          <p className="text-sm text-rose-200">{wsError}</p>
          <div className="flex justify-center gap-3">
            <button
              type="button"
              onClick={retry}
              className="rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-navy-950 transition hover:bg-emerald-400"
            >
              Retry Connection
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:space-y-8 sm:px-6 sm:py-10 animate-fade-in-up">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <ConnectionBadge
            status={connectionStatus}
            attempt={reconnectAttempt}
            lastSeq={lastSeq}
          />
          {wsError && (
            <button
              type="button"
              onClick={retry}
              className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-2.5 py-1 text-xs font-semibold text-rose-200 hover:bg-rose-500/20"
            >
              Retry Stream
            </button>
          )}
        </div>
        <span className="text-xs text-slate-400">
          Real-time WebSocket stream (
          <code className="text-emerald-300">/ws?matchId={matchId}</code>)
        </span>
      </div>

      {headerMatch && (
        <ScoreboardHeader
          match={headerMatch}
          inningsLabel={`Innings ${matchDoc?.currentInnings || 1} (${
            currentInningsObj?.battingTeam || headerMatch.battingTeam
          }) • Cycle #${matchCycle}`}
          toss={
            matchDoc?.isDemo
              ? `${matchDoc?.teams?.home?.shortName || 'IND'} won the toss and elected to bat (Synthetic Demo)`
              : null
          }
        />
      )}

      {recentOvers.length > 0 && <RecentOversStrip recentOvers={recentOvers} />}

      {/* Scorecard & Commentary Tabs */}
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
                  isActive ? 'text-emerald-300' : 'text-slate-400 hover:text-slate-200'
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

      <section aria-live="polite">
        {activeTab === 'summary' && (
          <div className="space-y-6">
            <div className="grid gap-6 lg:grid-cols-2">
              <BattingTable batters={activeBatters} title="Crease Batters" />
              <BowlingTable bowlers={currentBowlers} title="Current Bowler" />
            </div>

            <CommentaryFeed
              commentary={feedItems.slice(0, 6)}
              heading="Latest Live Commentary"
            />
          </div>
        )}

        {activeTab === 'scorecard' && (
          <div className="space-y-6">
            {Array.isArray(matchDoc?.innings) && matchDoc.innings.length > 0 ? (
              matchDoc.innings.map((inn) => {
                const mapped = mapInningsScorecard(inn);
                return (
                  <div key={inn.inningsNumber} className="space-y-4">
                    <h2 className="text-base font-bold text-white">
                      Innings {inn.inningsNumber}: {inn.battingTeam} ({inn.runs}/{inn.wickets} in{' '}
                      {Math.floor((inn.legalBalls || 0) / 6)}.{(inn.legalBalls || 0) % 6} ov)
                    </h2>
                    <div className="grid gap-6 lg:grid-cols-2">
                      <BattingTable batters={mapped.batting} title={`${inn.battingTeam} Batting`} />
                      <BowlingTable bowlers={mapped.bowling} title={`${inn.bowlingTeam} Bowling`} />
                    </div>
                  </div>
                );
              })
            ) : (
              <EmptyState
                title="Scorecard pending"
                description="Full innings batting and bowling tables appear as soon as the first ball is bowled."
              />
            )}
          </div>
        )}

        {activeTab === 'commentary' && (
          <CommentaryFeed
            commentary={feedItems}
            heading={`Full Ball-by-Ball Commentary (${feedItems.length})`}
          />
        )}
      </section>

      {headerMatch && (
        <MatchEngagementHub
          matchId={headerMatch.id}
          matchDoc={matchDoc}
          match={headerMatch}
          latestChatEvent={latestChatEvent}
          latestSettlementEvent={latestSettlementEvent}
        />
      )}
    </main>
  );
}

export default LiveMatchCentreView;
