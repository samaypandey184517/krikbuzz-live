import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import env, { getAllowedOrigins } from './config/env.js';
import AppError from './utils/AppError.js';
import User from './models/User.js';
import Match from './models/Match.js';
import Ball from './models/Ball.js';
import Prediction from './models/Prediction.js';
import Chat from './models/Chat.js';
import AiInteraction from './models/AiInteraction.js';
import createGeminiClient from './config/gemini.js';
import createAuthService from './services/authService.js';
import createMatchService from './services/matchService.js';
import createPredictionService from './services/predictionService.js';
import createLeaderboardService from './services/leaderboardService.js';
import createAiService from './services/aiService.js';
import createChatService from './services/chatService.js';
import createSimulatorService from './services/simulatorService.js';
import createAuthController from './controllers/authController.js';
import createMatchController from './controllers/matchController.js';
import createPredictionController from './controllers/predictionController.js';
import createChatController from './controllers/chatController.js';
import createAiController from './controllers/aiController.js';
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
  chatModel = Chat,
  aiInteractionModel = AiInteraction,
  geminiClient = createGeminiClient(),
  onChatApproved = null,
  onSimulateStep = null,
  onBallSimulated = null,
  getJwtSecret = () => env.jwtSecret,
  getJwtExpiresIn = () => env.jwtExpiresIn,
  disableRateLimit = false,
  disableChatRateLimit = false,
  disableAiRateLimit = false,
} = {}) {
  const app = express();
  const allowedOrigins = getAllowedOrigins(env.clientUrl);

  app.set('trust proxy', 1);
  app.use(helmet());
  app.use(
    cors({
      origin(requestOrigin, callback) {
        if (!requestOrigin) {
          return callback(null, true);
        }
        const normalized = requestOrigin.trim().replace(/\/+$/, '');
        if (allowedOrigins.includes(normalized)) {
          return callback(null, true);
        }
        return callback(
          new AppError(`Origin "${requestOrigin}" is not allowed by CORS.`, 403, 'CORS_FORBIDDEN')
        );
      },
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
  const aiService = createAiService({
    geminiClient,
    matchModel,
    ballModel,
    aiInteractionModel,
  });
  const chatService = createChatService({
    chatModel,
    matchModel,
    aiService,
    onMessageApproved: onChatApproved,
  });

  const defaultSimulator = createSimulatorService({
    matchModel,
    ballModel,
    registry: new Map(),
    onBallPersisted: (payload) => onBallSimulated?.(payload),
    onBallAiCommentary: ({ matchId, ball }) =>
      aiService.processBallCommentary({ matchId, ball }),
    onOverComplete: async ({ matchId, matchCycle, innings, over, runs }) => {
      await predictionService.settleOverPredictions({
        matchId,
        matchCycle,
        innings,
        over,
        actualRuns: runs,
      });
    },
  });

  const simulateStep = onSimulateStep || (({ matchId, delivery }) => defaultSimulator.tickMatch(matchId, delivery));

  const authController = createAuthController(authService);
  const matchController = createMatchController(matchService, { simulateStep });
  const predictionController = createPredictionController({
    predictionService,
    leaderboardService,
  });
  const chatController = createChatController(chatService);
  const aiController = createAiController(aiService);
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
    chatController,
    aiController,
    verifyToken,
    requireAdmin,
    disableChatRateLimit,
    disableAiRateLimit,
  });
  const apiRouter = createApiRouter({ authRouter, matchRouter });

  app.use('/api', apiRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

export default createApp;
