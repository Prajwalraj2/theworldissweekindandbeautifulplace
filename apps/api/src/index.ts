import { createServer } from './server';
import { env } from './config/env';
import { logger } from './lib/logger';

const app = createServer();

const server = app.listen(env.PORT, () => {
  logger.info(`API listening on http://localhost:${env.PORT} (${env.NODE_ENV})`);
});

function shutdown(signal: string) {
  logger.info(`${signal} received — shutting down`);
  server.close(() => process.exit(0));
  // force-exit if connections don't drain in time
  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
