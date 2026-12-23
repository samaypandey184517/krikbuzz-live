import Match from '../models/Match.js';
import Ball from '../models/Ball.js';
import AppError from '../utils/AppError.js';
import {
  calculateRequiredRunRate,
  calculateRunRate,
  formatOvers,
} from './cricketScoringService.js';

const ALLOWED_STATUSES = ['scheduled', 'live', 'innings_break', 'paused', 'completed'];

export function formatMatchSummary(doc) {
  const match = typeof doc.toJSON === 'function' ? doc.toJSON() : doc;
  const currentInningsObj = Array.isArray(match.innings)
    ? match.innings.find((inn) => inn.inningsNumber === match.currentInnings) ||
      match.innings[match.innings.length - 1]
    : null;

  const legalBalls = currentInningsObj?.legalBalls ?? 0;
  const runs = currentInningsObj?.runs ?? 0;
  const wickets = currentInningsObj?.wickets ?? 0;
  const overs = formatOvers(legalBalls);
  const runRate = calculateRunRate(runs, legalBalls);
  const rrr =
    (match.currentInnings || 1) === 2
      ? calculateRequiredRunRate(match.target, runs, match.totalOvers, legalBalls)
      : null;

  const id = match.slug || String(match.id || match._id);

  return {
    id,
    slug: match.slug || null,
    isDemo: Boolean(match.isDemo),
    demoNotice: match.isDemo ? 'Synthetic simulated demo match data' : null,
    title: match.title,
    format: match.format,
    totalOvers: match.totalOvers,
    venue: match.venue,
    status: match.status,
    latestSeq: match.latestSeq ?? 0,
    matchCycle: match.matchCycle ?? 1,
    currentInnings: match.currentInnings ?? 1,
    teams: {
      home: {
        name: match.teams?.home?.name,
        shortName: match.teams?.home?.shortName,
      },
      away: {
        name: match.teams?.away?.name,
        shortName: match.teams?.away?.shortName,
      },
    },
    target: match.target ?? null,
    result: match.result ?? null,
    score: currentInningsObj
      ? {
          battingTeam: currentInningsObj.battingTeam,
          bowlingTeam: currentInningsObj.bowlingTeam,
          runs,
          wickets,
          legalBalls,
          overs,
          runRate,
          crr: runRate,
          rrr,
          target: match.target ?? null,
        }
      : null,
    scoreboardSummary: currentInningsObj
      ? {
          battingTeam: currentInningsObj.battingTeam,
          runs,
          wickets,
          overs,
          crr: runRate,
          rrr,
          target: match.target ?? null,
        }
      : null,
  };
}

export function createMatchService({ matchModel = Match, ballModel = Ball } = {}) {
  async function findMatchDoc(matchId) {
    if (matchId === 'demo') {
      return matchModel.findOne({ slug: 'demo' });
    }
    return matchModel.findById(matchId);
  }

  async function listMatches({ status } = {}) {
    const filter = {};
    if (status && ALLOWED_STATUSES.includes(status)) {
      filter.status = status;
    } else if (status && !ALLOWED_STATUSES.includes(status)) {
      throw new AppError(`Invalid match status filter: ${status}`, 400, 'VALIDATION_ERROR');
    }

    const query = matchModel.find(filter);
    const docs =
      typeof query?.sort === 'function' ? await query.sort({ createdAt: -1 }) : await query;
    const list = Array.isArray(docs) ? docs : [];

    return list.map(formatMatchSummary);
  }

  async function getMatchById(matchId) {
    const doc = await findMatchDoc(matchId);
    if (!doc) {
      throw new AppError('Match not found.', 404, 'NOT_FOUND');
    }
    const plain = typeof doc.toJSON === 'function' ? doc.toJSON() : { ...doc };
    return {
      ...plain,
      id: plain.slug || String(plain.id || plain._id),
      summary: formatMatchSummary(doc),
    };
  }

  async function getMatchBalls(matchId, { since = 0, limit = 200 } = {}) {
    const doc = await findMatchDoc(matchId);
    if (!doc) {
      throw new AppError('Match not found.', 404, 'NOT_FOUND');
    }

    const resolvedMatchKey = doc.slug || String(doc.id || doc._id);
    const safeLimit = Math.min(Math.max(1, Number(limit) || 200), 500);

    const query = ballModel.find({
      matchId: resolvedMatchKey,
      seq: { $gt: since },
    });

    let docs;
    if (typeof query?.sort === 'function') {
      const sorted = query.sort({ seq: 1 });
      docs =
        typeof sorted?.limit === 'function' ? await sorted.limit(safeLimit + 1) : await sorted;
    } else {
      docs = await query;
    }

    const rawList = Array.isArray(docs) ? docs : [];
    const hasMore = rawList.length > safeLimit;
    const sliced = hasMore ? rawList.slice(0, safeLimit) : rawList;
    const balls = sliced.map((b) => (typeof b.toJSON === 'function' ? b.toJSON() : b));

    return {
      matchId: resolvedMatchKey,
      since,
      latestSeq: doc.latestSeq ?? 0,
      balls,
      hasMore,
    };
  }

  return { listMatches, getMatchById, getMatchBalls };
}

export default createMatchService;
