import AppError from '../utils/AppError.js';

export const DEMO_MATCH_SLUG = 'demo';
export const DEMO_TOTAL_OVERS = 5;

export const DEMO_TEAMS = {
  home: {
    name: 'India Demo XI',
    shortName: 'IND',
    players: [
      'R. Sharma (Demo)',
      'S. Gill (Demo)',
      'V. Kohli (Demo)',
      'S. Yadav (Demo)',
      'R. Pant (Demo)',
      'H. Pandya (Demo)',
      'R. Jadeja (Demo)',
      'A. Patel (Demo)',
      'K. Yadav (Demo)',
      'J. Bumrah (Demo)',
      'A. Singh (Demo)',
    ],
    bowlers: [
      'J. Bumrah (Demo)',
      'A. Singh (Demo)',
      'H. Pandya (Demo)',
      'K. Yadav (Demo)',
      'R. Jadeja (Demo)',
    ],
  },
  away: {
    name: 'Australia Demo XI',
    shortName: 'AUS',
    players: [
      'T. Head (Demo)',
      'M. Marsh (Demo)',
      'S. Smith (Demo)',
      'G. Maxwell (Demo)',
      'M. Stoinis (Demo)',
      'T. David (Demo)',
      'J. Inglis (Demo)',
      'P. Cummins (Demo)',
      'M. Starc (Demo)',
      'A. Zampa (Demo)',
      'J. Hazlewood (Demo)',
    ],
    bowlers: [
      'M. Starc (Demo)',
      'J. Hazlewood (Demo)',
      'P. Cummins (Demo)',
      'A. Zampa (Demo)',
      'G. Maxwell (Demo)',
    ],
  },
};

export function formatOvers(legalBalls = 0) {
  const safeBalls = Math.max(0, Number(legalBalls) || 0);
  return `${Math.floor(safeBalls / 6)}.${safeBalls % 6}`;
}

export function calculateRunRate(totalRuns = 0, legalBalls = 0) {
  const safeRuns = Math.max(0, Number(totalRuns) || 0);
  const safeBalls = Math.max(0, Number(legalBalls) || 0);
  if (safeBalls === 0) return 0;
  return Number((safeRuns / (safeBalls / 6)).toFixed(2));
}

export function calculateRequiredRunRate(target, currentRuns = 0, totalOvers = 20, legalBalls = 0) {
  if (target === null || target === undefined) return null;
  const runsRemaining = Math.max(0, Number(target) - (Number(currentRuns) || 0));
  if (runsRemaining === 0) return 0;
  const remainingBalls = Math.max(0, Number(totalOvers) * 6 - (Number(legalBalls) || 0));
  if (remainingBalls === 0) return null;
  return Number(((runsRemaining * 6) / remainingBalls).toFixed(2));
}

function createBatterEntry(name) {
  return {
    name,
    runs: 0,
    balls: 0,
    fours: 0,
    sixes: 0,
    isOut: false,
    dismissal: '',
  };
}

function createBowlerEntry(name) {
  return {
    name,
    legalBalls: 0,
    maidens: 0,
    runs: 0,
    wickets: 0,
  };
}

export function createInitialInningsState({ inningsNumber, battingTeamObj, bowlingTeamObj }) {
  const batters = battingTeamObj.players?.length
    ? battingTeamObj.players
    : Array.from({ length: 11 }, (_, i) => `${battingTeamObj.shortName} Batter ${i + 1}`);
  const bowlers = bowlingTeamObj.bowlers?.length
    ? bowlingTeamObj.bowlers
    : bowlingTeamObj.players?.slice(-5) || [`${bowlingTeamObj.shortName} Bowler 1`];

  const opener1 = createBatterEntry(batters[0]);
  const opener2 = createBatterEntry(batters[1] || `${battingTeamObj.shortName} Batter 2`);
  const firstBowler = createBowlerEntry(bowlers[0]);

  return {
    inningsNumber,
    battingTeam: battingTeamObj.shortName,
    bowlingTeam: bowlingTeamObj.shortName,
    runs: 0,
    wickets: 0,
    legalBalls: 0,
    extras: {
      total: 0,
      wides: 0,
      noBalls: 0,
      byes: 0,
      legByes: 0,
    },
    striker: opener1,
    nonStriker: opener2,
    currentBowler: firstBowler,
    nextBatterIndex: 2,
    nextBowlerIndex: 1,
    battingCard: [opener1, opener2],
    bowlingCard: [firstBowler],
    fallOfWickets: [],
    completedOvers: [],
    currentOver: {
      overNumber: 0,
      runs: 0,
      wickets: 0,
      hasBoundary: false,
      summary: [],
    },
  };
}

export function createDemoMatchSeed({ intervalMs = 3000, totalOvers = DEMO_TOTAL_OVERS } = {}) {
  return {
    slug: DEMO_MATCH_SLUG,
    isDemo: true,
    title: 'India Demo XI vs Australia Demo XI — Live Simulator (Demo)',
    format: totalOvers <= 10 ? 'T10' : 'T20',
    totalOvers,
    venue: 'Krikbuzz Virtual Arena (Simulated)',
    status: 'live',
    teams: DEMO_TEAMS,
    toss: { winner: 'IND', decision: 'bat' },
    currentInnings: 1,
    latestSeq: 0,
    matchCycle: 1,
    target: null,
    result: null,
    innings: [
      createInitialInningsState({
        inningsNumber: 1,
        battingTeamObj: DEMO_TEAMS.home,
        bowlingTeamObj: DEMO_TEAMS.away,
      }),
    ],
    simulator: {
      active: true,
      intervalMs,
      lastTickAt: null,
    },
  };
}

function getTeamByShortName(matchState, shortName) {
  if (matchState.teams.home.shortName === shortName) return matchState.teams.home;
  return matchState.teams.away;
}

function syncCardBatter(battingCard, updatedBatter) {
  const index = battingCard.findIndex((b) => b.name === updatedBatter.name);
  if (index >= 0) {
    battingCard[index] = { ...updatedBatter };
  } else {
    battingCard.push({ ...updatedBatter });
  }
}

function syncCardBowler(bowlingCard, updatedBowler) {
  const index = bowlingCard.findIndex((b) => b.name === updatedBowler.name);
  if (index >= 0) {
    bowlingCard[index] = { ...updatedBowler };
  } else {
    bowlingCard.push({ ...updatedBowler });
  }
}

function formatDeliveryBadge({ runsBat, extrasType, extrasRuns, isWicket }) {
  if (isWicket) return 'W';
  if (extrasType === 'wide') return extrasRuns > 1 ? `Wd+${extrasRuns - 1}` : 'Wd';
  if (extrasType === 'noball') return runsBat > 0 ? `Nb+${runsBat}` : 'Nb';
  if (extrasType === 'bye') return `B${extrasRuns}`;
  if (extrasType === 'legbye') return `Lb${extrasRuns}`;
  return String(runsBat);
}

function buildDeliveryCommentary({
  batter,
  bowler,
  runsBat,
  extrasType,
  isWicket,
  wicketKind,
  fielder,
}) {
  if (isWicket) {
    if (wicketKind === 'caught' && fielder) {
      return `OUT! ${bowler} gets ${batter} caught by ${fielder}. (Simulated)`;
    }
    if (wicketKind === 'lbw') {
      return `OUT! ${bowler} traps ${batter} right in front — LBW! (Simulated)`;
    }
    if (wicketKind === 'runout') {
      return `OUT! Sharp fielding catches ${batter} short of the crease — run out! (Simulated)`;
    }
    return `OUT! ${bowler} knocks over ${batter}'s stumps! (Simulated)`;
  }

  if (extrasType === 'wide') {
    return `Wide ball from ${bowler}, drifts down the leg side (+1 extra). (Simulated)`;
  }
  if (extrasType === 'noball') {
    return runsBat > 0
      ? `No-ball! ${batter} still puts it away for ${runsBat} plus the extra run. (Simulated)`
      : `No-ball! ${bowler} oversteps, free run to the batting side. (Simulated)`;
  }
  if (extrasType === 'bye' || extrasType === 'legbye') {
    return `${extrasType === 'bye' ? 'Bye' : 'Leg-bye'} taken off ${bowler} as the batters cross. (Simulated)`;
  }
  if (runsBat === 6) {
    return `SIX! ${batter} launches ${bowler} cleanly over the ropes! (Simulated)`;
  }
  if (runsBat === 4) {
    return `FOUR! Crisp boundary by ${batter} off ${bowler}. (Simulated)`;
  }
  if (runsBat === 0) {
    return `Dot ball — ${bowler} hits a tight line to ${batter}. (Simulated)`;
  }
  return `${batter} works ${bowler} away for ${runsBat} run${runsBat === 1 ? '' : 's'}. (Simulated)`;
}

export function resetDemoMatchCycle(matchState) {
  const nextCycle = (matchState.matchCycle || 1) + 1;
  matchState.matchCycle = nextCycle;
  matchState.status = 'live';
  matchState.currentInnings = 1;
  matchState.target = null;
  matchState.result = null;
  // IMPORTANT: latestSeq NEVER resets across match cycles.
  matchState.innings = [
    createInitialInningsState({
      inningsNumber: 1,
      battingTeamObj: matchState.teams.home,
      bowlingTeamObj: matchState.teams.away,
    }),
  ];
  return matchState;
}

export function startSecondInnings(matchState) {
  const firstInnings = matchState.innings[0];
  const battingTeamObj = getTeamByShortName(matchState, firstInnings.bowlingTeam);
  const bowlingTeamObj = getTeamByShortName(matchState, firstInnings.battingTeam);

  matchState.currentInnings = 2;
  matchState.status = 'live';
  matchState.target = firstInnings.runs + 1;

  if (matchState.innings.length < 2) {
    matchState.innings.push(
      createInitialInningsState({
        inningsNumber: 2,
        battingTeamObj,
        bowlingTeamObj,
      })
    );
  }
  return matchState;
}

/**
 * Pure cricket scoring transition: applies one delivery to an in-memory match object
 * and returns { matchState, ballPayload }.
 */
export function applyDeliveryToMatch(rawMatchState, deliveryInput) {
  const matchState = structuredClone(rawMatchState);

  if (matchState.status === 'completed') {
    throw new AppError('Cannot bowl a delivery on a completed match.', 409, 'MATCH_COMPLETED');
  }
  if (matchState.status === 'innings_break') {
    startSecondInnings(matchState);
  }

  const inningsIndex = (matchState.currentInnings || 1) - 1;
  const innings = matchState.innings[inningsIndex];
  if (!innings) {
    throw new AppError('Active innings state is missing.', 500, 'INTERNAL_ERROR');
  }

  const maxBalls = (matchState.totalOvers || DEMO_TOTAL_OVERS) * 6;
  if (innings.wickets >= 10 || innings.legalBalls >= maxBalls) {
    throw new AppError('Current innings has already ended.', 409, 'INNINGS_ENDED');
  }

  const extrasType = deliveryInput.extrasType || 'none';
  const runsBat = Number(deliveryInput.runsBat || 0);
  const extrasRuns =
    deliveryInput.extras !== undefined
      ? Number(deliveryInput.extras)
      : extrasType === 'wide' || extrasType === 'noball'
        ? 1
        : 0;
  const isWicket = Boolean(deliveryInput.wicket || deliveryInput.isWicket);
  const wicketKind = isWicket ? deliveryInput.wicketKind || 'caught' : null;
  const fielder = isWicket ? deliveryInput.fielder || null : null;

  if (runsBat < 0 || runsBat > 6 || !Number.isInteger(runsBat)) {
    throw new AppError('runsBat must be an integer between 0 and 6.', 400, 'VALIDATION_ERROR');
  }
  if (extrasRuns < 0 || !Number.isInteger(extrasRuns)) {
    throw new AppError('extras must be a non-negative integer.', 400, 'VALIDATION_ERROR');
  }
  if ((extrasType === 'wide' || extrasType === 'bye' || extrasType === 'legbye') && runsBat > 0) {
    throw new AppError(
      `Bat runs cannot be scored on a ${extrasType} delivery.`,
      400,
      'VALIDATION_ERROR'
    );
  }

  const isLegal = extrasType !== 'wide' && extrasType !== 'noball';
  const deliveryTotalRuns = runsBat + extrasRuns;

  const over = Math.floor(innings.legalBalls / 6);
  const ballNumber = (innings.legalBalls % 6) + 1;
  const displayOver = `${over}.${ballNumber}`;

  const strikerName = innings.striker?.name || 'Batter';
  const nonStrikerName = innings.nonStriker?.name || 'Partner';
  const bowlerName = innings.currentBowler?.name || 'Bowler';

  // Update team totals & extras
  innings.runs += deliveryTotalRuns;
  if (extrasRuns > 0) {
    innings.extras.total = (innings.extras.total || 0) + extrasRuns;
    if (extrasType === 'wide') innings.extras.wides += extrasRuns;
    if (extrasType === 'noball') innings.extras.noBalls += extrasRuns;
    if (extrasType === 'bye') innings.extras.byes += extrasRuns;
    if (extrasType === 'legbye') innings.extras.legByes += extrasRuns;
  }

  // Update striker stats
  if (innings.striker) {
    innings.striker.runs += runsBat;
    if (extrasType !== 'wide') {
      innings.striker.balls += 1;
    }
    if (runsBat === 4) innings.striker.fours += 1;
    if (runsBat === 6) innings.striker.sixes += 1;
    syncCardBatter(innings.battingCard, innings.striker);
  }

  // Update bowler stats (byes/legbyes are not charged to bowler runs)
  const bowlerRunsConceded =
    extrasType === 'bye' || extrasType === 'legbye' ? 0 : deliveryTotalRuns;
  if (innings.currentBowler) {
    innings.currentBowler.runs += bowlerRunsConceded;
    if (isLegal) {
      innings.currentBowler.legalBalls += 1;
    }
    if (isWicket && wicketKind !== 'runout') {
      innings.currentBowler.wickets += 1;
    }
    syncCardBowler(innings.bowlingCard, innings.currentBowler);
  }

  // Advance legal ball counter
  if (isLegal) {
    innings.legalBalls += 1;
  }

  // Track current over progress
  const badge = formatDeliveryBadge({ runsBat, extrasType, extrasRuns, isWicket });
  if (!innings.currentOver || innings.currentOver.overNumber !== over) {
    innings.currentOver = {
      overNumber: over,
      runs: 0,
      wickets: 0,
      hasBoundary: false,
      summary: [],
    };
  }
  innings.currentOver.runs += deliveryTotalRuns;
  if (isWicket) innings.currentOver.wickets += 1;
  if (runsBat === 4 || runsBat === 6) innings.currentOver.hasBoundary = true;
  innings.currentOver.summary.push(badge);

  // Handle wicket & next batter
  const battingTeamObj = getTeamByShortName(matchState, innings.battingTeam);
  const bowlingTeamObj = getTeamByShortName(matchState, innings.bowlingTeam);

  if (isWicket) {
    innings.wickets += 1;
    if (innings.striker) {
      innings.striker.isOut = true;
      innings.striker.dismissal =
        wicketKind === 'caught' && fielder
          ? `c ${fielder} b ${bowlerName}`
          : wicketKind === 'lbw'
            ? `lbw b ${bowlerName}`
            : wicketKind === 'runout'
              ? 'run out'
              : `b ${bowlerName}`;
      syncCardBatter(innings.battingCard, innings.striker);
    }

    innings.fallOfWickets.push({
      wicketNumber: innings.wickets,
      runs: innings.runs,
      legalBalls: innings.legalBalls,
      batter: strikerName,
    });

    if (innings.wickets < 10) {
      const roster = battingTeamObj.players || [];
      const nextName =
        roster[innings.nextBatterIndex] ||
        `${innings.battingTeam} Batter ${innings.nextBatterIndex + 1}`;
      innings.nextBatterIndex = (innings.nextBatterIndex || 2) + 1;
      const incoming = createBatterEntry(nextName);
      innings.striker = incoming;
      innings.battingCard.push(incoming);
    } else {
      innings.striker = null;
    }
  }

  // Strike rotation on odd runs (bat runs, bye, or legbye)
  const runningRuns =
    extrasType === 'bye' || extrasType === 'legbye' ? extrasRuns : runsBat;
  if (!isWicket && runningRuns % 2 === 1 && innings.striker && innings.nonStriker) {
    const temp = innings.striker;
    innings.striker = innings.nonStriker;
    innings.nonStriker = temp;
  }

  // Check over completion
  const isOverComplete = isLegal && innings.legalBalls % 6 === 0;
  let eventType = 'ball';
  let completedOverSummary = null;

  if (isOverComplete) {
    eventType = 'over_end';
    if (
      innings.currentOver.runs === 0 &&
      innings.currentBowler &&
      innings.currentOver.summary.length >= 6
    ) {
      innings.currentBowler.maidens += 1;
      syncCardBowler(innings.bowlingCard, innings.currentBowler);
    }
    completedOverSummary = {
      innings: matchState.currentInnings,
      over: over + 1,
      runs: innings.currentOver.runs,
      wickets: innings.currentOver.wickets,
      hasBoundary: innings.currentOver.hasBoundary,
    };
    innings.completedOvers.push({ ...innings.currentOver });
    innings.currentOver = {
      overNumber: over + 1,
      runs: 0,
      wickets: 0,
      hasBoundary: false,
      summary: [],
    };

    // End of over strike swap
    if (innings.striker && innings.nonStriker) {
      const temp = innings.striker;
      innings.striker = innings.nonStriker;
      innings.nonStriker = temp;
    }

    // Rotate bowler for next over if innings continues
    if (innings.wickets < 10 && innings.legalBalls < maxBalls) {
      const bowlerPool = bowlingTeamObj.bowlers?.length
        ? bowlingTeamObj.bowlers
        : [`${innings.bowlingTeam} Bowler 1`];
      const nextBowlerIdx = (innings.nextBowlerIndex || 1) % bowlerPool.length;
      const nextBowlerName = bowlerPool[nextBowlerIdx];
      innings.nextBowlerIndex = nextBowlerIdx + 1;

      const existingBowler = innings.bowlingCard.find((b) => b.name === nextBowlerName);
      if (existingBowler) {
        innings.currentBowler = { ...existingBowler };
      } else {
        const freshBowler = createBowlerEntry(nextBowlerName);
        innings.currentBowler = freshBowler;
        innings.bowlingCard.push(freshBowler);
      }
    }
  }

  // Check innings / match completion
  const target = matchState.target;
  const chasedTarget = matchState.currentInnings === 2 && target !== null && innings.runs >= target;
  const inningsEnded = innings.wickets >= 10 || innings.legalBalls >= maxBalls || chasedTarget;

  if (inningsEnded) {
    if (matchState.currentInnings === 1) {
      eventType = 'innings_end';
      matchState.status = 'innings_break';
      matchState.target = innings.runs + 1;
    } else {
      eventType = 'match_end';
      matchState.status = 'completed';
      const firstRuns = matchState.innings[0]?.runs ?? 0;
      if (innings.runs >= target) {
        const wicketsLeft = 10 - innings.wickets;
        matchState.result = `${innings.battingTeam} won by ${wicketsLeft} wicket${
          wicketsLeft === 1 ? '' : 's'
        } (Simulated)`;
      } else if (innings.runs === firstRuns) {
        matchState.result = 'Match tied (Simulated)';
      } else {
        const margin = firstRuns - innings.runs;
        matchState.result = `${innings.bowlingTeam} won by ${margin} run${
          margin === 1 ? '' : 's'
        } (Simulated)`;
      }
    }
  }

  const nextSeq = (matchState.latestSeq || 0) + 1;
  matchState.latestSeq = nextSeq;
  matchState.simulator = {
    ...(matchState.simulator || {}),
    active: true,
    lastTickAt: new Date(),
  };

  const crr = calculateRunRate(innings.runs, innings.legalBalls);
  const rrr =
    matchState.currentInnings === 2
      ? calculateRequiredRunRate(
          matchState.target,
          innings.runs,
          matchState.totalOvers,
          innings.legalBalls
        )
      : null;

  const commentary =
    deliveryInput.commentary ||
    buildDeliveryCommentary({
      batter: strikerName,
      bowler: bowlerName,
      runsBat,
      extrasType,
      isWicket,
      wicketKind,
      fielder,
    });

  const ballPayload = {
    matchId: matchState.slug || String(matchState.id || matchState._id),
    seq: nextSeq,
    innings: matchState.currentInnings,
    over,
    ballNumber,
    overNumber: over,
    ballInOver: ballNumber,
    displayOver,
    batter: strikerName,
    nonStriker: nonStrikerName,
    bowler: bowlerName,
    runs: deliveryTotalRuns,
    runsBat,
    extras: extrasRuns,
    extrasType,
    totalRuns: deliveryTotalRuns,
    isLegal,
    isLegalDelivery: isLegal,
    wicket: isWicket,
    isWicket,
    wicketDetails: isWicket
      ? { kind: wicketKind, batterOut: strikerName, fielder }
      : { kind: null, batterOut: null, fielder: null },
    isBoundary: runsBat === 4 || runsBat === 6,
    isDemo: Boolean(matchState.isDemo),
    eventType,
    badge,
    commentary,
    scoreSnapshot: {
      runs: innings.runs,
      wickets: innings.wickets,
      legalBalls: innings.legalBalls,
      overs: formatOvers(innings.legalBalls),
      crr,
      rrr,
    },
  };

  return { matchState, ballPayload, completedOver: completedOverSummary };
}
