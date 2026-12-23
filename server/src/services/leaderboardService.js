import Prediction from '../models/Prediction.js';
import Match from '../models/Match.js';
import User from '../models/User.js';
import AppError from '../utils/AppError.js';

export function createLeaderboardService({
  predictionModel = Prediction,
  matchModel = Match,
  userModel = User,
} = {}) {
  async function findMatchDoc(matchId) {
    if (matchId === 'demo') {
      return matchModel.findOne({ slug: 'demo' });
    }
    return matchModel.findById(matchId);
  }

  async function getMatchLeaderboard(matchId, { limit = 50 } = {}) {
    const matchDoc = await findMatchDoc(matchId);
    if (!matchDoc) {
      throw new AppError('Match not found.', 404, 'NOT_FOUND');
    }

    const resolvedMatchId = matchDoc.slug || String(matchDoc.id || matchDoc._id);
    const settled = await predictionModel.find({
      matchId: resolvedMatchId,
      status: 'settled',
    });

    const settledList = Array.isArray(settled) ? settled : [];
    if (settledList.length === 0) {
      return {
        scope: 'match',
        matchId: resolvedMatchId,
        entries: [],
      };
    }

    const statsByUser = new Map();
    for (const item of settledList) {
      const uid = String(item.userId);
      const current = statsByUser.get(uid) || {
        userId: uid,
        totalPoints: 0,
        correctPredictions: 0,
        predictionsCount: 0,
      };
      current.totalPoints += Number(item.pointsAwarded) || 0;
      current.correctPredictions += item.isCorrect ? 1 : 0;
      current.predictionsCount += 1;
      statsByUser.set(uid, current);
    }

    const userIds = Array.from(statsByUser.keys());
    const users = await userModel.find({ _id: { $in: userIds } });
    const nameById = new Map(
      (Array.isArray(users) ? users : []).map((u) => [String(u._id || u.id), u.name])
    );

    const safeLimit = Math.min(Math.max(1, Number(limit) || 50), 100);

    const sorted = Array.from(statsByUser.values())
      .map((entry) => ({
        userId: entry.userId,
        name: nameById.get(entry.userId) || 'Cricket Fan',
        totalPoints: entry.totalPoints,
        correctPredictions: entry.correctPredictions,
        predictionsCount: entry.predictionsCount,
        accuracyPercent: entry.predictionsCount
          ? Math.round((entry.correctPredictions / entry.predictionsCount) * 100)
          : 0,
      }))
      .sort((a, b) => {
        if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
        if (b.correctPredictions !== a.correctPredictions) {
          return b.correctPredictions - a.correctPredictions;
        }
        if (a.predictionsCount !== b.predictionsCount) {
          return a.predictionsCount - b.predictionsCount;
        }
        return a.name.localeCompare(b.name);
      })
      .slice(0, safeLimit)
      .map((entry, index) => ({
        rank: index + 1,
        ...entry,
      }));

    return {
      scope: 'match',
      matchId: resolvedMatchId,
      entries: sorted,
    };
  }

  return { getMatchLeaderboard };
}

export default createLeaderboardService;
