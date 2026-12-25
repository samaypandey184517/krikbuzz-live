export function createPredictionController({ predictionService, leaderboardService }) {
  async function createPrediction(req, res, next) {
    try {
      const prediction = await predictionService.createPrediction({
        userId: req.user.id,
        matchId: req.params.id,
        ...req.validatedBody,
      });

      return res.status(201).json({
        success: true,
        prediction,
        data: { prediction },
      });
    } catch (error) {
      return next(error);
    }
  }

  async function getMyPredictions(req, res, next) {
    try {
      const predictions = await predictionService.getMyPredictionsForMatch(
        req.user.id,
        req.params.id
      );

      return res.status(200).json({
        success: true,
        predictions,
        data: { predictions },
      });
    } catch (error) {
      return next(error);
    }
  }

  async function getMatchLeaderboard(req, res, next) {
    try {
      const limit = req.query?.limit ? Number(req.query.limit) : 50;
      const leaderboard = await leaderboardService.getMatchLeaderboard(req.params.id, { limit });

      return res.status(200).json({
        success: true,
        entries: leaderboard.entries,
        leaderboard: leaderboard.entries,
        data: leaderboard,
      });
    } catch (error) {
      return next(error);
    }
  }

  return { createPrediction, getMyPredictions, getMatchLeaderboard };
}

export default createPredictionController;
