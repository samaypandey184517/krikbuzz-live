import Match from '../models/Match.js';
import AppError from '../utils/AppError.js';

const ALLOWED_STATUSES = ['scheduled', 'live', 'innings_break', 'paused', 'completed'];

function formatOvers(legalBalls = 0) {
  const safeBalls = Math.max(0, Number(legalBalls) || 0);
  return `${Math.floor(safeBalls / 6)}.${safeBalls % 6}`;
}

export function formatMatchSummary(doc) {
  const match = typeof doc.toJSON === 'function' ? doc.toJSON() : doc;
  const currentInningsObj = Array.isArray(match.innings)
    ? match.innings.find((inn) => inn.inningsNumber === match.currentInnings) ||
      match.innings[match.innings.length - 1]
    : null;

  const legalBalls = currentInningsObj?.legalBalls ?? 0;
  const runs = currentInningsObj?.runs ?? 0;
  const crr = legalBalls > 0 ? Number(((runs * 6) / legalBalls).toFixed(2)) : 0;

  return {
    id: String(match.id || match._id),
    title: match.title,
    format: match.format,
    totalOvers: match.totalOvers,
    venue: match.venue,
    status: match.status,
    latestSeq: match.latestSeq ?? 0,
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
    scoreboardSummary: currentInningsObj
      ? {
          battingTeam: currentInningsObj.battingTeam,
          runs,
          wickets: currentInningsObj.wickets ?? 0,
          overs: formatOvers(legalBalls),
          crr,
          rrr: null,
          target: match.target ?? null,
        }
      : null,
  };
}

export function createMatchService({ matchModel = Match } = {}) {
  async function listMatches({ status } = {}) {
    const filter = {};
    if (status && ALLOWED_STATUSES.includes(status)) {
      filter.status = status;
    } else if (status && !ALLOWED_STATUSES.includes(status)) {
      throw new AppError(`Invalid match status filter: ${status}`, 400, 'VALIDATION_ERROR');
    }

    const query = matchModel.find(filter);
    const docs = typeof query?.sort === 'function' ? await query.sort({ createdAt: -1 }) : await query;
    const list = Array.isArray(docs) ? docs : [];

    return list.map(formatMatchSummary);
  }

  async function getMatchById(matchId) {
    const doc = await matchModel.findById(matchId);
    if (!doc) {
      throw new AppError('Match not found.', 404, 'NOT_FOUND');
    }
    return typeof doc.toJSON === 'function' ? doc.toJSON() : { ...doc, id: String(doc.id || doc._id) };
  }

  return { listMatches, getMatchById };
}

export default createMatchService;
