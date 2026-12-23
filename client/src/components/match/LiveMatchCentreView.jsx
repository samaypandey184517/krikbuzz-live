import { useMemo } from 'react';
import useMatchWebSocket from '../../hooks/useMatchWebSocket.js';
import ConnectionBadge from '../ui/ConnectionBadge.jsx';
import EmptyState from '../ui/EmptyState.jsx';
import ScoreboardHeader from './ScoreboardHeader.jsx';
import RecentOversStrip from './RecentOversStrip.jsx';
import CommentaryFeed from './CommentaryFeed.jsx';

function formatBallForFeed(ball) {
  let type = 'regular';
  if (ball.wicket) type = 'wicket';
  else if (ball.isBoundary) type = 'boundary';
  else if (ball.extrasType && ball.extrasType !== 'none') type = 'extra';

  return {
    id: `seq-${ball.seq}`,
    over: ball.displayOver || `${ball.over}.${ball.ballNumber}`,
    ball: ball.badge || String(ball.runs ?? 0),
    runsText: ball.wicket
      ? 'OUT'
      : ball.extrasType && ball.extrasType !== 'none'
        ? `${ball.extrasType.toUpperCase()} (${ball.runs})`
        : `${ball.runs} run${ball.runs === 1 ? '' : 's'}`,
    batter: ball.batter,
    bowler: ball.bowler,
    type,
    text: ball.commentary,
    aiCommentary: null,
  };
}

function LiveMatchCentreView({ matchId }) {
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
      series: `Live WebSocket Simulator • Cycle #${matchCycle}`,
      format: matchDoc.format,
      venue: matchDoc.venue,
      status: matchStatus,
      battingTeam: activeBatting,
      crr: scoreboard?.crr ?? scoreboard?.runRate ?? 0,
      rrr: scoreboard?.rrr ?? null,
      target: target ?? scoreboard?.target ?? null,
      result,
      statusNote:
        result ||
        (matchStatus === 'innings_break'
          ? `Innings Break — Target ${target}`
          : `Live stream synced at seq #${lastSeq}`),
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
        <div className="rounded-2xl border border-slate-800 bg-navy-850 p-8 text-center text-sm text-slate-300">
          Connecting to live backend match stream...
        </div>
      </main>
    );
  }

  if (wsError && !headerMatch) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
        <EmptyState
          title="Live Match Stream Unavailable"
          description={wsError}
          actionLabel="← Back to All Matches"
          actionTo="/"
        />
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:space-y-8 sm:px-6 sm:py-10 animate-fade-in-up">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <ConnectionBadge
          status={connectionStatus}
          attempt={reconnectAttempt}
          lastSeq={lastSeq}
        />
        <span className="text-xs text-slate-400">
          Real-time WebSocket stream (<code className="text-emerald-300">/ws?matchId={matchId}</code>)
        </span>
      </div>

      {headerMatch && (
        <ScoreboardHeader
          match={headerMatch}
          inningsLabel={`Innings ${scoreboard?.battingTeam || 1} • Cycle #${matchCycle}`}
          toss={`${matchDoc?.teams?.home?.shortName || 'IND'} won the toss and elected to bat (Simulated)`}
        />
      )}

      {recentOvers.length > 0 && <RecentOversStrip recentOvers={recentOvers} />}

      <CommentaryFeed
        commentary={feedItems}
        heading="Live Ball-by-Ball Commentary (WebSocket + Replay)"
      />
    </main>
  );
}

export default LiveMatchCentreView;
