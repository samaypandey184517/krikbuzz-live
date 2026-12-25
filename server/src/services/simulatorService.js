import Match from '../models/Match.js';
import Ball from '../models/Ball.js';
import env from '../config/env.js';
import AppError from '../utils/AppError.js';
import {
  DEMO_MATCH_SLUG,
  DEMO_TOTAL_OVERS,
  applyDeliveryToMatch,
  createDemoMatchSeed,
  resetDemoMatchCycle,
  startSecondInnings,
} from './cricketScoringService.js';

// Global registry prevents duplicate interval timers across hot reloads / dev restarts.
const globalRegistryKey = '__krikbuzzSimulatorRegistry';
if (!globalThis[globalRegistryKey]) {
  globalThis[globalRegistryKey] = new Map();
}

const WEIGHTED_OUTCOMES = [
  { weight: 32, runsBat: 0, extrasType: 'none', extras: 0, wicket: false },
  { weight: 32, runsBat: 1, extrasType: 'none', extras: 0, wicket: false },
  { weight: 9, runsBat: 2, extrasType: 'none', extras: 0, wicket: false },
  { weight: 2, runsBat: 3, extrasType: 'none', extras: 0, wicket: false },
  { weight: 10, runsBat: 4, extrasType: 'none', extras: 0, wicket: false },
  { weight: 5, runsBat: 6, extrasType: 'none', extras: 0, wicket: false },
  { weight: 3, runsBat: 0, extrasType: 'wide', extras: 1, wicket: false },
  { weight: 2, runsBat: 1, extrasType: 'noball', extras: 1, wicket: false },
  { weight: 5, runsBat: 0, extrasType: 'none', extras: 0, wicket: true },
];

const WICKET_KINDS = ['caught', 'bowled', 'lbw', 'caught'];

export function pickWeightedOutcome(rng = Math.random, fielderPool = []) {
  const totalWeight = WEIGHTED_OUTCOMES.reduce((sum, item) => sum + item.weight, 0);
  let roll = rng() * totalWeight;
  let chosen = WEIGHTED_OUTCOMES[0];

  for (const item of WEIGHTED_OUTCOMES) {
    roll -= item.weight;
    if (roll <= 0) {
      chosen = item;
      break;
    }
  }

  if (!chosen.wicket) {
    return { ...chosen };
  }

  const wicketKind = WICKET_KINDS[Math.floor(rng() * WICKET_KINDS.length) % WICKET_KINDS.length];
  const fielder =
    wicketKind === 'caught' && fielderPool.length > 0
      ? fielderPool[Math.floor(rng() * fielderPool.length) % fielderPool.length]
      : null;

  return {
    ...chosen,
    wicketKind,
    fielder,
  };
}

function toPlainObject(doc) {
  if (!doc) return null;
  if (typeof doc.toObject === 'function') return doc.toObject();
  const clean = {};
  for (const [key, value] of Object.entries(doc)) {
    if (typeof value !== 'function') {
      clean[key] = value;
    }
  }
  return structuredClone(clean);
}

export function createSimulatorService({
  matchModel = Match,
  ballModel = Ball,
  intervalMs = env.simulatorIntervalMs,
  totalOvers = DEMO_TOTAL_OVERS,
  retentionLimit = 500,
  rng = Math.random,
  registry = globalThis[globalRegistryKey],
  onBallPersisted = null,
  onBallAiCommentary = null,
  onOverComplete = null,
  logger = console,
} = {}) {
  const matchKey = DEMO_MATCH_SLUG;
  let queuePromise = Promise.resolve();

  function enqueue(fn) {
    const run = queuePromise.then(fn);
    queuePromise = run.catch(() => {});
    return run;
  }

  async function findDemoMatchDoc() {
    return matchModel.findOne({ slug: matchKey });
  }

  async function getLatestPersistedSeq() {
    const query = ballModel.findOne({ matchId: matchKey });
    const latestBall =
      typeof query?.sort === 'function' ? await query.sort({ seq: -1 }) : await query;
    return latestBall?.seq || 0;
  }

  async function ensureDemoMatch() {
    let matchDoc = await findDemoMatchDoc();

    if (!matchDoc) {
      const seed = createDemoMatchSeed({ intervalMs, totalOvers });
      matchDoc = await matchModel.create(seed);
      logger.log('[Simulator] Created persistent synthetic demo match ("demo").');
      return matchDoc;
    }

    // Recover sequence counter if a previous crash wrote a ball before updating Match.
    const latestBallSeq = await getLatestPersistedSeq();
    if (latestBallSeq > (matchDoc.latestSeq || 0)) {
      matchDoc.latestSeq = latestBallSeq;
      if (typeof matchDoc.save === 'function') {
        await matchDoc.save();
      } else if (typeof matchModel.updateOne === 'function') {
        await matchModel.updateOne({ slug: matchKey }, { latestSeq: latestBallSeq });
      }
      logger.log(`[Simulator] Recovered demo match sequence counter to seq=${latestBallSeq}.`);
    }

    return matchDoc;
  }

  async function persistMatchUpdate(matchDoc, nextState) {
    Object.assign(matchDoc, {
      status: nextState.status,
      currentInnings: nextState.currentInnings,
      latestSeq: nextState.latestSeq,
      matchCycle: nextState.matchCycle,
      target: nextState.target,
      result: nextState.result,
      innings: nextState.innings,
      simulator: nextState.simulator,
    });

    if (typeof matchDoc.markModified === 'function') {
      matchDoc.markModified('innings');
      matchDoc.markModified('simulator');
    }

    if (typeof matchDoc.save === 'function') {
      return matchDoc.save();
    }

    if (typeof matchModel.updateOne === 'function') {
      await matchModel.updateOne({ slug: matchKey }, nextState);
    }
    return matchDoc;
  }

  async function tick(customDelivery = null) {
    return enqueue(async () => {
      const matchDoc = await ensureDemoMatch();
      let workingState = toPlainObject(matchDoc);

      if (workingState.status === 'completed') {
        workingState = resetDemoMatchCycle(workingState);
        if (
          retentionLimit > 0 &&
          workingState.latestSeq > retentionLimit &&
          typeof ballModel.deleteMany === 'function'
        ) {
          const cutoffSeq = workingState.latestSeq - retentionLimit;
          ballModel
            .deleteMany({ matchId: matchKey, seq: { $lte: cutoffSeq } })
            .catch((err) => {
              logger.warn?.('[Simulator] Demo ball retention cleanup skipped:', err?.message || err);
            });
        }
        logger.log(
          `[Simulator] Demo match reset for cycle #${workingState.matchCycle} (continuing at seq=${workingState.latestSeq + 1}).`
        );
      } else if (workingState.status === 'innings_break') {
        workingState = startSecondInnings(workingState);
        logger.log(
          `[Simulator] Starting 2nd innings for demo match (target=${workingState.target}).`
        );
      }

      const activeInnings = workingState.innings[(workingState.currentInnings || 1) - 1];
      const bowlingTeam =
        workingState.teams.home.shortName === activeInnings?.bowlingTeam
          ? workingState.teams.home
          : workingState.teams.away;

      const delivery =
        customDelivery || pickWeightedOutcome(rng, bowlingTeam?.players || []);

      const { matchState: nextState, ballPayload, completedOver } = applyDeliveryToMatch(
        workingState,
        delivery
      );

      // Persist Ball FIRST before treating the delivery as completed.
      const savedBall = await ballModel.create(ballPayload);
      await persistMatchUpdate(matchDoc, nextState);

      const resolvedMatchId = nextState.slug || String(nextState.id || nextState._id);

      if (typeof onBallPersisted === 'function') {
        onBallPersisted({
          matchId: resolvedMatchId,
          ball: savedBall,
          match: nextState,
        });
      }

      if (typeof onBallAiCommentary === 'function') {
        Promise.resolve(
          onBallAiCommentary({
            matchId: resolvedMatchId,
            ball: savedBall,
            match: nextState,
          })
        ).catch((error) => {
          logger.error?.('[Simulator] Async AI commentary failed:', error?.message || error);
        });
      }

      if (completedOver && typeof onOverComplete === 'function') {
        await onOverComplete({
          matchId: resolvedMatchId,
          matchCycle: nextState.matchCycle || 1,
          ...completedOver,
        });
      }

      return { match: nextState, ball: savedBall, completedOver };
    });
  }

  async function start() {
    if (registry.has(matchKey)) {
      return { started: false, reason: 'already_running', intervalMs };
    }

    await ensureDemoMatch();

    const timer = setInterval(() => {
      tick().catch((error) => {
        logger.error('[Simulator] Tick failed:', error.message);
      });
    }, intervalMs);

    if (typeof timer.unref === 'function') {
      timer.unref();
    }

    registry.set(matchKey, timer);
    logger.log(`[Simulator] Always-running demo simulator started (interval=${intervalMs}ms).`);

    return { started: true, intervalMs };
  }

  function stop() {
    const existing = registry.get(matchKey);
    if (!existing) return false;
    clearInterval(existing);
    registry.delete(matchKey);
    logger.log('[Simulator] Stopped demo simulator timer.');
    return true;
  }

  function isRunning() {
    return registry.has(matchKey);
  }

  async function tickMatch(targetMatchId = DEMO_MATCH_SLUG, customDelivery = null) {
    if (!targetMatchId || targetMatchId === matchKey) {
      return tick(customDelivery);
    }

    return enqueue(async () => {
      const matchDoc = await matchModel.findById(targetMatchId);
      if (!matchDoc) {
        throw new AppError('Match not found.', 404, 'NOT_FOUND');
      }

      let workingState = toPlainObject(matchDoc);
      if (workingState.status === 'completed') {
        throw new AppError('Match is already completed.', 409, 'MATCH_COMPLETED');
      }
      if (workingState.status === 'innings_break') {
        workingState = startSecondInnings(workingState);
      }

      const activeInnings = workingState.innings[(workingState.currentInnings || 1) - 1];
      const bowlingTeam =
        workingState.teams.home.shortName === activeInnings?.bowlingTeam
          ? workingState.teams.home
          : workingState.teams.away;

      const delivery =
        customDelivery || pickWeightedOutcome(rng, bowlingTeam?.players || []);

      const { matchState: nextState, ballPayload, completedOver } = applyDeliveryToMatch(
        workingState,
        delivery
      );

      const savedBall = await ballModel.create(ballPayload);
      await persistMatchUpdate(matchDoc, nextState);

      const resolvedMatchId = nextState.slug || String(nextState.id || nextState._id);

      if (typeof onBallPersisted === 'function') {
        onBallPersisted({
          matchId: resolvedMatchId,
          ball: savedBall,
          match: nextState,
        });
      }

      if (typeof onBallAiCommentary === 'function') {
        Promise.resolve(
          onBallAiCommentary({
            matchId: resolvedMatchId,
            ball: savedBall,
            match: nextState,
          })
        ).catch((error) => {
          logger.error?.('[Simulator] Async AI commentary failed:', error?.message || error);
        });
      }

      if (completedOver && typeof onOverComplete === 'function') {
        await onOverComplete({
          matchId: resolvedMatchId,
          matchCycle: nextState.matchCycle || 1,
          ...completedOver,
        });
      }

      return { match: nextState, ball: savedBall, completedOver };
    });
  }

  return {
    ensureDemoMatch,
    tick,
    tickMatch,
    start,
    stop,
    isRunning,
  };
}

export default createSimulatorService;
