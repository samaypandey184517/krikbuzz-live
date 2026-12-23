import { Router } from 'express';
import { validateObjectIdParam } from '../middleware/validate.js';

export function createMatchRoutes({ matchController }) {
  const router = Router();

  router.get('/', matchController.listMatches);
  router.get('/:matchId', validateObjectIdParam('matchId'), matchController.getMatchById);

  return router;
}

export default createMatchRoutes;
