import http from 'node:http';
import env, { validateEnv } from './config/env.js';
import { connectDatabase, disconnectDatabase, ensureDatabaseIndexes } from './config/db.js';
import createGeminiClient, { isUsableApiKey } from './config/gemini.js';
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
  await ensureDatabaseIndexes();

  if (!isUsableApiKey(env.geminiApiKey)) {
    console.warn(
      '[Server] GEMINI_API_KEY is missing or placeholder; running AI commentary & Ask the Match in deterministic fallback mode.'
    );
  }

  await simulator.start();

  server.listen(env.port, '0.0.0.0', () => {
    console.log(
      `[Server] Krikbuzz Live API & WS listening on http://0.0.0.0:${env.port} (${env.nodeEnv})`
    );
  });
}

let isShuttingDown = false;

async function shutdown(signal) {
  if (isShuttingDown) return;
  isShuttingDown = true;
  console.log(`[Server] Received ${signal}. Shutting down gracefully...`);

  const forceTimer = setTimeout(() => {
    console.error('[Server] Forced exit after shutdown timeout.');
    process.exit(1);
  }, 8000);
  if (typeof forceTimer.unref === 'function') {
    forceTimer.unref();
  }

  simulator.stop();
  await wsServer.close();
  server.close(async () => {
    await disconnectDatabase();
    clearTimeout(forceTimer);
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

startServer().catch((error) => {
  console.error('[Server] Fatal startup error:', error.message);
  process.exit(1);
});
