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
      const match = await matchService.getMatchById(req.params.matchId);
      return res.status(200).json({
        success: true,
        data: { match },
      });
    } catch (error) {
      return next(error);
    }
  }

  return { listMatches, getMatchById };
}

export default createMatchController;
