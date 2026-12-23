import http from 'node:http';
import env, { validateEnv } from './config/env.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import createApp from './app.js';
import createSimulatorService from './services/simulatorService.js';
import attachWebSocketServer from './ws/wsServer.js';

const app = createApp();
const server = http.createServer(app);
const wsServer = attachWebSocketServer({ server });
const simulator = createSimulatorService({
  onBallPersisted: (payload) => wsServer.broadcastBall(payload),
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
