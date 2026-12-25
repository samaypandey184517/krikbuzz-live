export const ALLOWED_PREDICTION_BUCKETS = [
  { id: '0-5', label: '0-5 Runs', description: 'Tight / quiet over' },
  { id: '6-10', label: '6-10 Runs', description: 'Balanced scoring over' },
  { id: '11+', label: '11+ Runs', description: 'Big boundary over' },
];

export function getInitials(name = '') {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!parts.length) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function adaptMatchSummaryForUi(summary) {
  if (!summary) return null;
  const homeShort = summary.teams?.home?.shortName || 'HOME';
  const awayShort = summary.teams?.away?.shortName || 'AWAY';
  const score = summary.score || null;
  const battingTeam = score?.battingTeam || homeShort;

  const teamScore = (shortName) => {
    if (score && score.battingTeam === shortName) {
      return {
        score: `${score.runs}/${score.wickets}`,
        overs: score.overs,
      };
    }
    return {
      score: summary.status === 'scheduled' ? '—' : 'Yet to bat',
      overs: summary.status === 'scheduled' ? null : '0.0',
    };
  };

  return {
    id: summary.id || summary.slug || summary._id,
    title: summary.title,
    series: summary.isDemo
      ? `Live WebSocket Simulator • Cycle #${summary.matchCycle || 1}`
      : summary.format || 'Match Centre',
    format: summary.format || 'T20',
    totalOvers: summary.totalOvers || 20,
    venue: summary.venue || 'Stadium',
    status: summary.status === 'scheduled' ? 'upcoming' : summary.status,
    rawStatus: summary.status,
    isDemo: Boolean(summary.isDemo),
    isFeatured: summary.id === 'demo' || summary.slug === 'demo',
    latestSeq: summary.latestSeq ?? 0,
    matchCycle: summary.matchCycle ?? 1,
    currentInnings: summary.currentInnings ?? 1,
    battingTeam,
    crr: score?.crr ?? score?.runRate ?? 0,
    rrr: score?.rrr ?? null,
    target: summary.target ?? score?.target ?? null,
    result: summary.result ?? null,
    statusNote:
      summary.result ||
      (score
        ? `${battingTeam} ${score.runs}/${score.wickets} (${score.overs} ov) • CRR ${score.crr ?? score.runRate ?? 0}`
        : 'Scheduled fixture'),
    recentBalls: [],
    teams: {
      home: {
        name: summary.teams?.home?.name || homeShort,
        shortName: homeShort,
        accent: '#38bdf8',
        ...teamScore(homeShort),
      },
      away: {
        name: summary.teams?.away?.name || awayShort,
        shortName: awayShort,
        accent: '#facc15',
        ...teamScore(awayShort),
      },
    },
  };
}

export function formatBallForFeed(ball) {
  let type = 'regular';
  if (ball.wicket) type = 'wicket';
  else if (ball.isBoundary || ball.runsBat === 4 || ball.runsBat === 6) type = 'boundary';
  else if (ball.extrasType && ball.extrasType !== 'none') type = 'extra';

  const badge =
    ball.badge ||
    (ball.wicket
      ? 'W'
      : ball.extrasType === 'wide'
        ? 'Wd'
        : ball.extrasType === 'noball'
          ? 'Nb'
          : String(ball.runs ?? 0));

  return {
    id: `seq-${ball.seq}`,
    seq: ball.seq,
    over: ball.displayOver || `${ball.over}.${ball.ballNumber}`,
    ball: badge,
    runsText: ball.wicket
      ? 'OUT'
      : ball.extrasType && ball.extrasType !== 'none'
        ? `${ball.extrasType.toUpperCase()} (${ball.runs})`
        : `${ball.runs} run${ball.runs === 1 ? '' : 's'}`,
    batter: ball.batter,
    bowler: ball.bowler,
    type,
    text: ball.commentary || 'Delivery recorded.',
    aiCommentary: ball.aiCommentary || null,
    aiStatus: ball.aiStatus || 'pending',
  };
}

export function computeLockedThroughOver(matchDoc) {
  if (!matchDoc || matchDoc.status === 'completed') {
    return Number.POSITIVE_INFINITY;
  }

  const currentInnings = matchDoc.currentInnings || 1;
  const activeInnings = Array.isArray(matchDoc.innings)
    ? matchDoc.innings.find((inn) => inn.inningsNumber === currentInnings)
    : null;

  if (!activeInnings) return 0;

  const totalOvers = matchDoc.totalOvers || 20;
  const maxBalls = totalOvers * 6;
  if ((activeInnings.wickets || 0) >= 10 || (activeInnings.legalBalls || 0) >= maxBalls) {
    return totalOvers;
  }

  const legalBalls = activeInnings.legalBalls || 0;
  const completedOvers = Math.floor(legalBalls / 6);
  const hasBallInCurrentOver =
    legalBalls % 6 > 0 ||
    (activeInnings.currentOver &&
      activeInnings.currentOver.overNumber === completedOvers &&
      Array.isArray(activeInnings.currentOver.summary) &&
      activeInnings.currentOver.summary.length > 0);

  return hasBallInCurrentOver ? completedOvers + 1 : completedOvers;
}

export function mapInningsScorecard(inningsDoc) {
  if (!inningsDoc) return { batting: [], bowling: [] };

  const strikerName = inningsDoc.striker?.name;
  const nonStrikerName = inningsDoc.nonStriker?.name;
  const currentBowlerName = inningsDoc.currentBowler?.name;

  const batting = (inningsDoc.battingCard || []).map((batter) => {
    let role = batter.isOut ? 'out' : 'not_out';
    if (!batter.isOut && batter.name === strikerName) role = 'striker';
    else if (!batter.isOut && batter.name === nonStrikerName) role = 'non_striker';

    return {
      name: batter.name,
      runs: batter.runs || 0,
      balls: batter.balls || 0,
      fours: batter.fours || 0,
      sixes: batter.sixes || 0,
      role,
      status: batter.isOut ? batter.dismissal || 'out' : 'not out',
    };
  });

  const bowling = (inningsDoc.bowlingCard || []).map((bowler) => {
    const balls = bowler.legalBalls || 0;
    return {
      name: bowler.name,
      overs: `${Math.floor(balls / 6)}.${balls % 6}`,
      maidens: bowler.maidens || 0,
      runs: bowler.runs || 0,
      wickets: bowler.wickets || 0,
      isCurrent: bowler.name === currentBowlerName,
    };
  });

  return { batting, bowling };
}
