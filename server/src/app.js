import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import env from './config/env.js';
import User from './models/User.js';
import Match from './models/Match.js';
import Ball from './models/Ball.js';
import Prediction from './models/Prediction.js';
import createAuthService from './services/authService.js';
import createMatchService from './services/matchService.js';
import createPredictionService from './services/predictionService.js';
import createLeaderboardService from './services/leaderboardService.js';
import createAuthController from './controllers/authController.js';
import createMatchController from './controllers/matchController.js';
import createPredictionController from './controllers/predictionController.js';
import createAuthMiddleware from './middleware/auth.js';
import createAuthRoutes from './routes/authRoutes.js';
import createMatchRoutes from './routes/matchRoutes.js';
import createApiRouter from './routes/index.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

export function createApp({
  userModel = User,
  matchModel = Match,
  ballModel = Ball,
  predictionModel = Prediction,
  getJwtSecret = () => env.jwtSecret,
  getJwtExpiresIn = () => env.jwtExpiresIn,
  disableRateLimit = false,
} = {}) {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: env.clientUrl,
      credentials: true,
    })
  );
  app.use(express.json({ limit: '1mb' }));

  const authService = createAuthService({
    userModel,
    getJwtSecret,
    getJwtExpiresIn,
  });
  const matchService = createMatchService({ matchModel, ballModel });
  const predictionService = createPredictionService({
    predictionModel,
    matchModel,
    userModel,
  });
  const leaderboardService = createLeaderboardService({
    predictionModel,
    matchModel,
    userModel,
  });

  const authController = createAuthController(authService);
  const matchController = createMatchController(matchService);
  const predictionController = createPredictionController({
    predictionService,
    leaderboardService,
  });
  const { verifyToken, requireAdmin } = createAuthMiddleware({
    userModel,
    getJwtSecret,
  });

  const authRouter = createAuthRoutes({
    authController,
    verifyToken,
    requireAdmin,
    disableRateLimit,
  });
  const matchRouter = createMatchRoutes({
    matchController,
    predictionController,
    verifyToken,
  });
  const apiRouter = createApiRouter({ authRouter, matchRouter });

  app.use('/api', apiRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

export default createApp;
