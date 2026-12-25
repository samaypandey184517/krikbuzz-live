export function createMatchController(matchService, { simulateStep = null } = {}) {
  async function listMatches(req, res, next) {
    try {
      const status = typeof req.query?.status === 'string' ? req.query.status.trim() : undefined;
      const matches = await matchService.listMatches({ status });
      return res.status(200).json({
        success: true,
        matches,
        data: { matches },
      });
    } catch (error) {
      return next(error);
    }
  }

  async function getMatchById(req, res, next) {
    try {
      const match = await matchService.getMatchById(req.params.id);
      return res.status(200).json({
        success: true,
        match,
        data: { match },
      });
    } catch (error) {
      return next(error);
    }
  }

  async function getMatchBalls(req, res, next) {
    try {
      const limit = req.query?.limit ? Number(req.query.limit) : 200;
      const result = await matchService.getMatchBalls(req.params.id, {
        since: req.validatedSince ?? 0,
        limit,
      });
      return res.status(200).json({
        success: true,
        matchId: result.matchId,
        since: result.since,
        latestSeq: result.latestSeq,
        balls: result.balls,
        hasMore: result.hasMore,
        data: result,
      });
    } catch (error) {
      return next(error);
    }
  }

  async function simulateBall(req, res, next) {
    try {
      if (typeof simulateStep !== 'function') {
        return res.status(501).json({
          success: false,
          error: { code: 'NOT_IMPLEMENTED', message: 'Simulator handler unavailable.' },
        });
      }

      const result = await simulateStep({
        matchId: req.params.id,
        delivery: req.validatedBody || null,
      });

      return res.status(200).json({
        success: true,
        ball: result.ball,
        match: result.match,
        completedOver: result.completedOver,
        data: result,
      });
    } catch (error) {
      return next(error);
    }
  }

  return { listMatches, getMatchById, getMatchBalls, simulateBall };
}

export default createMatchController;
