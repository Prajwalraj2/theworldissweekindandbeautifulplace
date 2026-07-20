import http from 'http';
import { env } from './config/env';
import { logger } from './lib/logger';
import { videoWorker, closeWorker } from './queue/worker';

// Tiny health server for container liveness checks.
const health = http.createServer((req, res) => {
  if (req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: 'ok', running: videoWorker.isRunning() }));
  } else {
    res.writeHead(404);
    res.end();
  }
});
health.listen(env.HEALTH_PORT, () => {
  logger.info(`worker up (concurrency=${env.WORKER_CONCURRENCY}); health on :${env.HEALTH_PORT}`);
});

async function shutdown(signal: string) {
  logger.info(`${signal} received — draining worker`);
  health.close();
  await closeWorker();
  process.exit(0);
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
