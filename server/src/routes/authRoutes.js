import { Router } from 'express';
import { validateLoginBody, validateSignupBody } from '../middleware/validate.js';
import { createRateLimiter } from '../middleware/rateLimit.js';

export function createAuthRoutes({
  authController,
  verifyToken,
  requireAdmin,
  disableRateLimit = false,
}) {
  const router = Router();

  const authLimiter = disableRateLimit
    ? (_req, _res, next) => next()
    : createRateLimiter({
        windowMs: 60_000,
        max: 20,
        message: 'Too many authentication attempts. Please wait a minute and try again.',
      });

  router.post('/signup', authLimiter, validateSignupBody, authController.signup);
  router.post('/register', authLimiter, validateSignupBody, authController.signup);
  router.post('/login', authLimiter, validateLoginBody, authController.login);
  router.get('/me', verifyToken, authController.me);
  router.get('/admin-check', verifyToken, requireAdmin, authController.adminCheck);
  router.get('/users', verifyToken, requireAdmin, authController.listUsers);

  return router;
}

export default createAuthRoutes;
