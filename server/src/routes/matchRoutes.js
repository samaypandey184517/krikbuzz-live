import { Router } from 'express';
import { createRateLimiter } from '../middleware/rateLimit.js';
import {
  validateAskBody,
  validateChatBody,
  validateMatchIdParam,
  validatePredictionBody,
  validateSimulateBody,
  validateSinceQuery,
} from '../middleware/validate.js';

export function createMatchRoutes({
  matchController,
  predictionController,
  chatController,
  aiController,
  verifyToken,
  requireAdmin,
  disableChatRateLimit = false,
  disableAiRateLimit = false,
}) {
  const router = Router();

  const chatRateLimiter = disableChatRateLimit
    ? (_req, _res, next) => next()
    : createRateLimiter({
        windowMs: 10_000,
        max: 5,
        message: 'Too many chat messages. Maximum 5 messages per 10 seconds.',
        keyGenerator: (req) => `chat:${req.user?.id || req.ip}`,
      });

  const aiRateLimiter = disableAiRateLimit
    ? (_req, _res, next) => next()
    : createRateLimiter({
        windowMs: 60_000,
        max: 20,
        message: 'Too many Ask the Match requests. Please slow down.',
        keyGenerator: (req) => `ask:${req.user?.id || req.ip}`,
      });

  router.get('/', matchController.listMatches);
  router.get('/:id', validateMatchIdParam('id'), matchController.getMatchById);
  router.get(
    '/:id/balls',
    validateMatchIdParam('id'),
    validateSinceQuery,
    matchController.getMatchBalls
  );

  if (verifyToken && requireAdmin) {
    router.post(
      '/:id/simulate',
      verifyToken,
      requireAdmin,
      validateMatchIdParam('id'),
      validateSimulateBody,
      matchController.simulateBall
    );
  }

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

  if (chatController && verifyToken) {
    router.get('/:id/chat', validateMatchIdParam('id'), chatController.listMessages);
    router.post(
      '/:id/chat',
      verifyToken,
      chatRateLimiter,
      validateMatchIdParam('id'),
      validateChatBody,
      chatController.postMessage
    );
  }

  if (aiController && verifyToken) {
    router.post(
      '/:id/ask',
      verifyToken,
      aiRateLimiter,
      validateMatchIdParam('id'),
      validateAskBody,
      aiController.askMatch
    );
    router.post(
      '/:id/ai/ask',
      verifyToken,
      aiRateLimiter,
      validateMatchIdParam('id'),
      validateAskBody,
      aiController.askMatch
    );
  }

  return router;
}

export default createMatchRoutes;
