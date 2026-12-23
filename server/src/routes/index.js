import { Router } from 'express';
import healthRoutes from './healthRoutes.js';
import createAuthRoutes from './authRoutes.js';
import createMatchRoutes from './matchRoutes.js';

export function createApiRouter({ authRouter, matchRouter }) {
  const router = Router();

  router.use('/health', healthRoutes);
  router.use('/auth', authRouter);
  router.use('/matches', matchRouter);

  return router;
}

export default createApiRouter;
