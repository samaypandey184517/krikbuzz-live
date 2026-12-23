import { Router } from 'express';
import {
  validateMatchIdParam,
  validatePredictionBody,
  validateSinceQuery,
} from '../middleware/validate.js';

export function createMatchRoutes({
  matchController,
  predictionController,
  verifyToken,
}) {
  const router = Router();

  router.get('/', matchController.listMatches);
  router.get('/:id', validateMatchIdParam('id'), matchController.getMatchById);
  router.get(
    '/:id/balls',
    validateMatchIdParam('id'),
    validateSinceQuery,
    matchController.getMatchBalls
  );

  if (predictionController && verifyToken) {
    router.post(
      '/:id/predictions',
      verifyToken,
      validateMatchIdParam('id'),
      validatePredictionBody,
      predictionController.createPrediction
    );
    router.get(
      '/:id/predictions/me',
      verifyToken,
      validateMatchIdParam('id'),
      predictionController.getMyPredictions
    );
    router.get(
      '/:id/leaderboard',
      validateMatchIdParam('id'),
      predictionController.getMatchLeaderboard
    );
  }

  return router;
}

export default createMatchRoutes;
