import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyDeliveryToMatch,
  calculateRequiredRunRate,
  calculateRunRate,
  createDemoMatchSeed,
  formatOvers,
  resetDemoMatchCycle,
  startSecondInnings,
} from '../src/services/cricketScoringService.js';

test('formatOvers and calculateRunRate handle edge cases and cricket arithmetic', () => {
  assert.equal(formatOvers(0), '0.0');
  assert.equal(formatOvers(5), '0.5');
  assert.equal(formatOvers(6), '1.0');
  assert.equal(formatOvers(27), '4.3');

  assert.equal(calculateRunRate(0, 0), 0);
  assert.equal(calculateRunRate(48, 24), 12);
  assert.equal(calculateRunRate(35, 27), 7.78);

  assert.equal(calculateRequiredRunRate(null, 20, 5, 10), null);
  assert.equal(calculateRequiredRunRate(40, 40, 5, 18), 0);
  assert.equal(calculateRequiredRunRate(40, 28, 5, 18), 6);
});

test('Scoring handles dot ball, singles, boundaries, wide, no-ball, bye/legbye, and wickets', () => {
  let state = createDemoMatchSeed({ totalOvers: 2 });

  // 1. Dot ball (0.1)
  ({ matchState: state } = applyDeliveryToMatch(state, { runsBat: 0 }));
  assert.equal(state.latestSeq, 1);
  assert.equal(state.innings[0].legalBalls, 1);
  assert.equal(state.innings[0].runs, 0);

  // 2. Single (0.2) -> swaps strike
  const initialStriker = state.innings[0].striker.name;
  const initialNonStriker = state.innings[0].nonStriker.name;
  ({ matchState: state } = applyDeliveryToMatch(state, { runsBat: 1 }));
  assert.equal(state.innings[0].legalBalls, 2);
  assert.equal(state.innings[0].runs, 1);
  assert.equal(state.innings[0].striker.name, initialNonStriker);
  assert.equal(state.innings[0].nonStriker.name, initialStriker);

  // 3. Four & Six boundaries (0.3 & 0.4)
  ({ matchState: state } = applyDeliveryToMatch(state, { runsBat: 4 }));
  ({ matchState: state } = applyDeliveryToMatch(state, { runsBat: 6 }));
  assert.equal(state.innings[0].legalBalls, 4);
  assert.equal(state.innings[0].runs, 11);
  assert.equal(state.innings[0].striker.fours, 1);
  assert.equal(state.innings[0].striker.sixes, 1);

  // 4. Wide delivery -> +1 team run, does NOT increment legalBalls or batter balls
  const strikerBallsBeforeWide = state.innings[0].striker.balls;
  let wideBall;
  ({ matchState: state, ballPayload: wideBall } = applyDeliveryToMatch(state, {
    runsBat: 0,
    extrasType: 'wide',
    extras: 1,
  }));
  assert.equal(wideBall.isLegal, false);
  assert.equal(wideBall.extrasType, 'wide');
  assert.equal(wideBall.extras, 1);
  assert.equal(state.innings[0].legalBalls, 4);
  assert.equal(state.innings[0].runs, 12);
  assert.equal(state.innings[0].extras.wides, 1);
  assert.equal(state.innings[0].striker.balls, strikerBallsBeforeWide);

  // 5. No-ball with boundary (4 off bat + 1 extra = 5 team runs, legalBalls unchanged!)
  let nbBall;
  ({ matchState: state, ballPayload: nbBall } = applyDeliveryToMatch(state, {
    runsBat: 4,
    extrasType: 'noball',
    extras: 1,
  }));
  assert.equal(nbBall.isLegal, false);
  assert.equal(nbBall.runs, 5);
  assert.equal(nbBall.extras, 1);
  assert.equal(state.innings[0].legalBalls, 4);
  assert.equal(state.innings[0].runs, 17);
  assert.equal(state.innings[0].extras.noBalls, 1);

  // 6. Bye (legal delivery, team gets extra, bowler not charged)
  const bowlerRunsBeforeBye = state.innings[0].currentBowler.runs;
  ({ matchState: state } = applyDeliveryToMatch(state, {
    runsBat: 0,
    extrasType: 'bye',
    extras: 2,
  }));
  assert.equal(state.innings[0].legalBalls, 5);
  assert.equal(state.innings[0].runs, 19);
  assert.equal(state.innings[0].extras.byes, 2);
  assert.equal(state.innings[0].currentBowler.runs, bowlerRunsBeforeBye);

  // 7. Wicket on 6th ball (0.6) -> over completes (1.0), bowler credited, new batter & new bowler
  const outgoingBatter = state.innings[0].striker.name;
  const openingBowler = state.innings[0].currentBowler.name;
  let wicketBall;
  ({ matchState: state, ballPayload: wicketBall } = applyDeliveryToMatch(state, {
    runsBat: 0,
    wicket: true,
    wicketKind: 'bowled',
  }));
  assert.equal(wicketBall.wicket, true);
  assert.equal(wicketBall.displayOver, '0.6');
  assert.equal(state.innings[0].wickets, 1);
  assert.equal(state.innings[0].legalBalls, 6);
  assert.equal(formatOvers(state.innings[0].legalBalls), '1.0');
  assert.equal(state.innings[0].completedOvers.length, 1);
  assert.notEqual(state.innings[0].striker.name, outgoingBatter);
  assert.notEqual(state.innings[0].currentBowler.name, openingBowler);
});

test('Innings progression, target chase completion, and match reset preserve sequence numbers', () => {
  let state = createDemoMatchSeed({ totalOvers: 1 }); // 6 balls per innings

  // Bowl 6 balls in innings 1 (4 runs per ball = 24 runs)
  for (let i = 0; i < 6; i += 1) {
    ({ matchState: state } = applyDeliveryToMatch(state, { runsBat: 4 }));
  }

  assert.equal(state.status, 'innings_break');
  assert.equal(state.target, 25);
  assert.equal(state.latestSeq, 6);

  // Start innings 2 and chase 25 in 5 balls (5 sixes = 30)
  state = startSecondInnings(state);
  assert.equal(state.currentInnings, 2);
  assert.equal(state.status, 'live');

  for (let i = 0; i < 5; i += 1) {
    ({ matchState: state } = applyDeliveryToMatch(state, { runsBat: 6 }));
  }

  assert.equal(state.status, 'completed');
  assert.equal(state.latestSeq, 11);
  assert.ok(state.result.includes('AUS won by 10 wickets'));

  // Reset match cycle — latestSeq must persist!
  state = resetDemoMatchCycle(state);
  assert.equal(state.status, 'live');
  assert.equal(state.matchCycle, 2);
  assert.equal(state.currentInnings, 1);
  assert.equal(state.target, null);
  assert.equal(state.latestSeq, 11);

  let nextBall;
  ({ matchState: state, ballPayload: nextBall } = applyDeliveryToMatch(state, { runsBat: 1 }));
  assert.equal(nextBall.seq, 12);
  assert.equal(state.latestSeq, 12);
});
