import http from 'node:http';
import env, { validateEnv } from './config/env.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import createGeminiClient from './config/gemini.js';
import createApp from './app.js';
import createSimulatorService from './services/simulatorService.js';
import createPredictionService from './services/predictionService.js';
import createLeaderboardService from './services/leaderboardService.js';
import createAiService from './services/aiService.js';
import attachWebSocketServer from './ws/wsServer.js';

let broadcastChatApproved = null;
let simulator = null;
const app = createApp({
  onChatApproved: (payload) => broadcastChatApproved?.(payload),
  onSimulateStep: ({ matchId, delivery }) => simulator.tickMatch(matchId, delivery),
});
const server = http.createServer(app);
const wsServer = attachWebSocketServer({ server });
broadcastChatApproved = ({ matchId, message }) => {
  wsServer.broadcastMatchEvent(matchId, {
    type: 'chat_message',
    data: message,
  });
};

const predictionService = createPredictionService();
const leaderboardService = createLeaderboardService();
const aiService = createAiService({
  geminiClient: createGeminiClient(),
});

simulator = createSimulatorService({
  onBallPersisted: (payload) => wsServer.broadcastBall(payload),
  onBallAiCommentary: ({ matchId, ball }) =>
    aiService.processBallCommentary({
      matchId,
      ball,
      onUpdate: (update) =>
        wsServer.broadcastMatchEvent(update.matchId, {
          type: 'ai_commentary_update',
          ...update,
        }),
    }),
  onOverComplete: async ({ matchId, matchCycle, innings, over, runs }) => {
    const settlement = await predictionService.settleOverPredictions({
      matchId,
      matchCycle,
      innings,
      over,
      actualRuns: runs,
    });

    if (settlement.settledCount > 0) {
      wsServer.broadcastMatchEvent(matchId, {
        type: 'prediction_settled',
        innings,
        over,
        actualRuns: runs,
        actualBucket: settlement.actualBucket,
        settledCount: settlement.settledCount,
      });

      const leaderboard = await leaderboardService.getMatchLeaderboard(matchId);
      wsServer.broadcastMatchEvent(matchId, {
        type: 'leaderboard_update',
        entries: leaderboard.entries,
      });
    }
  },
});

async function startServer() {
  validateEnv({ requireDb: true, requireJwt: true });
  await connectDatabase();

  await simulator.start();

  server.listen(env.port, () => {
    console.log(
      `[Server] Krikbuzz Live API & WS listening on http://localhost:${env.port} (${env.nodeEnv})`
    );
  });
}

async function shutdown(signal) {
  console.log(`[Server] Received ${signal}. Shutting down gracefully...`);
  simulator.stop();
  await wsServer.close();
  server.close(async () => {
    await disconnectDatabase();
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

startServer().catch((error) => {
  console.error('[Server] Fatal startup error:', error.message);
  process.exit(1);
});
