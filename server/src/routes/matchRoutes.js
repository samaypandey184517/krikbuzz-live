import { Router } from 'express';
import { validateMatchIdParam, validateSinceQuery } from '../middleware/validate.js';

export function createMatchRoutes({ matchController }) {
  const router = Router();

  router.get('/', matchController.listMatches);
  router.get('/:id', validateMatchIdParam('id'), matchController.getMatchById);
  router.get(
    '/:id/balls',
    validateMatchIdParam('id'),
    validateSinceQuery,
    matchController.getMatchBalls
  );

  return router;
}

export default createMatchRoutes;
