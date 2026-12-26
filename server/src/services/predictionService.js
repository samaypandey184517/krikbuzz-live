import Prediction, { ALLOWED_BUCKETS } from '../models/Prediction.js';
import Match from '../models/Match.js';
import User from '../models/User.js';
import AppError from '../utils/AppError.js';

export const POINTS_EXACT_BUCKET = 10;
export const POINTS_ADJACENT_BUCKET = 3;
export const POINTS_INCORRECT_BUCKET = 0;

export function getBucketForRuns(runs) {
  const safeRuns = Math.max(0, Number(runs) || 0);
  if (safeRuns <= 5) return '0-5';
  if (safeRuns <= 10) return '6-10';
  return '11+';
}

export function scoreBucketPrediction(predictedBucket, actualRuns) {
  const actualBucket = getBucketForRuns(actualRuns);
  const predictedIndex = ALLOWED_BUCKETS.indexOf(predictedBucket);
  const actualIndex = ALLOWED_BUCKETS.indexOf(actualBucket);

  if (predictedIndex === -1) {
    throw new AppError(`Invalid prediction bucket: ${predictedBucket}`, 400, 'VALIDATION_ERROR');
  }

  const distance = Math.abs(predictedIndex - actualIndex);
  if (distance === 0) {
    return {
      actualRuns,
      actualBucket,
      pointsAwarded: POINTS_EXACT_BUCKET,
      isCorrect: true,
    };
  }

  if (distance === 1) {
    return {
      actualRuns,
      actualBucket,
      pointsAwarded: POINTS_ADJACENT_BUCKET,
      isCorrect: false,
    };
  }

  return {
    actualRuns,
    actualBucket,
    pointsAwarded: POINTS_INCORRECT_BUCKET,
    isCorrect: false,
  };
}

export function isOverLocked(matchDoc, inningsNumber, overNumber) {
  if (!matchDoc) return true;
  if (matchDoc.status === 'completed') return true;

  const currentInnings = matchDoc.currentInnings || 1;
  if (inningsNumber < currentInnings) {
    return true;
  }
  if (inningsNumber > currentInnings) {
    return false;
  }

  const activeInnings = Array.isArray(matchDoc.innings)
    ? matchDoc.innings.find((inn) => inn.inningsNumber === inningsNumber)
    : null;

  if (!activeInnings) {
    return false;
  }

  const maxBalls = (matchDoc.totalOvers || 20) * 6;
  if ((activeInnings.wickets || 0) >= 10 || (activeInnings.legalBalls || 0) >= maxBalls) {
    return true;
  }

  const legalBalls = activeInnings.legalBalls || 0;
  const completedOvers = Math.floor(legalBalls / 6);

  // Over `completedOvers + 1` has started if any legal ball OR extra delivery has occurred in it.
  const hasBallInCurrentOver =
    legalBalls % 6 > 0 ||
    (activeInnings.currentOver &&
      activeInnings.currentOver.overNumber === completedOvers &&
      Array.isArray(activeInnings.currentOver.summary) &&
      activeInnings.currentOver.summary.length > 0);

  const lockedThroughOver = hasBallInCurrentOver ? completedOvers + 1 : completedOvers;
  return overNumber <= lockedThroughOver;
}

export function createPredictionService({
  predictionModel = Prediction,
  matchModel = Match,
  userModel = User,
} = {}) {
  const submissionLocks = new Map();
  const settlementLocks = new Map();

  function withKeyLock(lockMap, key, fn) {
    const prev = lockMap.get(key) || Promise.resolve();
    const run = prev.then(fn, fn);
    const tail = run.catch(() => {}).finally(() => {
      if (lockMap.get(key) === tail) {
        lockMap.delete(key);
      }
    });
    lockMap.set(key, tail);
    return run;
  }

  async function findMatchDoc(matchId) {
    if (matchId === 'demo') {
      return matchModel.findOne({ slug: 'demo' });
    }
    return matchModel.findById(matchId);
  }

  async function createPrediction({ userId, matchId, innings, over, bucket }) {
    const matchDoc = await findMatchDoc(matchId);
    if (!matchDoc) {
      throw new AppError('Match not found.', 404, 'NOT_FOUND');
    }

    const totalOvers = matchDoc.totalOvers || 20;
    if (over < 1 || over > totalOvers) {
      throw new AppError(
        `Over must be between 1 and ${totalOvers} for this match.`,
        400,
        'VALIDATION_ERROR'
      );
    }

    const resolvedMatchId = matchDoc.slug || String(matchDoc.id || matchDoc._id);
    const matchCycle = matchDoc.matchCycle || 1;
    const lockKey = `${userId}:${resolvedMatchId}:${matchCycle}:${innings}:${over}`;

    return withKeyLock(submissionLocks, lockKey, async () => {
      // Re-read authoritative match state inside lock right before creating prediction.
      const latestMatch = await findMatchDoc(matchId);
      if (isOverLocked(latestMatch, innings, over)) {
        throw new AppError(
          `Over ${over} in innings ${innings} has already started or completed and is locked.`,
          409,
          'OVER_LOCKED'
        );
      }

      const existing = await predictionModel.findOne({
        userId,
        matchId: resolvedMatchId,
        matchCycle,
        innings,
        over,
      });

      if (existing) {
        throw new AppError(
          `You have already predicted Over ${over} in Innings ${innings}.`,
          409,
          'DUPLICATE_PREDICTION'
        );
      }

      try {
        const created = await predictionModel.create({
          userId,
          matchId: resolvedMatchId,
          matchCycle,
          innings,
          over,
          targetOver: over,
          bucket,
          status: 'pending',
        });
        return typeof created.toJSON === 'function' ? created.toJSON() : created;
      } catch (error) {
        if (error.code === 11000) {
          throw new AppError(
            `You have already predicted Over ${over} in Innings ${innings}.`,
            409,
            'DUPLICATE_PREDICTION'
          );
        }
        throw error;
      }
    });
  }

  async function settleOverPredictions({
    matchId,
    matchCycle = 1,
    innings,
    over,
    actualRuns,
  }) {
    const settleKey = `${matchId}:${matchCycle}:${innings}:${over}`;

    return withKeyLock(settlementLocks, settleKey, async () => {
      const pendingList = await predictionModel.find({
        matchId,
        matchCycle,
        innings,
        over,
        status: 'pending',
      });

      if (!Array.isArray(pendingList) || pendingList.length === 0) {
        return { settledCount: 0, results: [] };
      }

      const settledResults = [];
      const settledAt = new Date();

      for (const pred of pendingList) {
        const predId = pred._id || pred.id;
        const scoring = scoreBucketPrediction(pred.bucket, actualRuns);

        // Atomic transition: pending -> settled ensures scoring can NEVER happen twice.
        const updated = await predictionModel.findOneAndUpdate(
          { _id: predId, status: 'pending' },
          {
            $set: {
              status: 'settled',
              actualRuns: scoring.actualRuns,
              actualBucket: scoring.actualBucket,
              pointsAwarded: scoring.pointsAwarded,
              isCorrect: scoring.isCorrect,
              settledAt,
            },
          },
          { returnDocument: 'after' }
        );

        if (!updated) {
          continue;
        }

        await userModel.findByIdAndUpdate(updated.userId, {
          $inc: {
            totalPoints: scoring.pointsAwarded,
            exactPredictions: scoring.isCorrect ? 1 : 0,
            predictionsCount: 1,
          },
        });

        settledResults.push(
          typeof updated.toJSON === 'function' ? updated.toJSON() : updated
        );
      }

      return {
        settledCount: settledResults.length,
        actualRuns,
        actualBucket: getBucketForRuns(actualRuns),
        results: settledResults,
      };
    });
  }

  async function getMyPredictionsForMatch(userId, matchId) {
    const matchDoc = await findMatchDoc(matchId);
    if (!matchDoc) {
      throw new AppError('Match not found.', 404, 'NOT_FOUND');
    }

    const resolvedMatchId = matchDoc.slug || String(matchDoc.id || matchDoc._id);
    const query = predictionModel.find({ userId, matchId: resolvedMatchId });
    const docs =
      typeof query?.sort === 'function' ? await query.sort({ createdAt: -1 }) : await query;

    const list = Array.isArray(docs) ? docs : [];
    return list.map((p) => (typeof p.toJSON === 'function' ? p.toJSON() : p));
  }

  return {
    createPrediction,
    settleOverPredictions,
    getMyPredictionsForMatch,
  };
}

export default createPredictionService;
