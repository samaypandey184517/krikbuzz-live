export function createMatchController(matchService) {
  async function listMatches(req, res, next) {
    try {
      const status = typeof req.query?.status === 'string' ? req.query.status.trim() : undefined;
      const matches = await matchService.listMatches({ status });
      return res.status(200).json({
        success: true,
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
        data: result,
      });
    } catch (error) {
      return next(error);
    }
  }

  return { listMatches, getMatchById, getMatchBalls };
}

export default createMatchController;
