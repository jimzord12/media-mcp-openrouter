import { serve } from '@hono/node-server';
import { loadConfig } from './config.ts';
import { connectDatabase } from './db/client.ts';
import { createLogger } from './logger.ts';
import { createService } from './service.ts';
import { closeHttpServer, shutdownSequence } from './shutdown.ts';
import { startUploadCleanup } from './uploads/cleanup.ts';

const config = loadConfig();
const logger = createLogger(config);
const database = connectDatabase(config);
database.pool.on('error', (error) => logger.error({ err: error }, 'idle database connection failed'));

const { app, uploads } = await createService(config, { logger, database });

const stopUploadCleanup = startUploadCleanup(uploads, config.uploadCleanupIntervalMs, logger);

const server = serve({ fetch: app.fetch, hostname: config.host, port: config.port }, (address) => {
  logger.info({ host: address.address, port: address.port, provider: config.mediaProvider }, 'listening');
});

let stopping = false;
async function shutdown(signal: string): Promise<void> {
  if (stopping) return;
  stopping = true;
  logger.info({ signal }, 'shutting down');
  const forced = setTimeout(() => process.exit(1), 10_000);
  forced.unref();
  const cleanupStopped = stopUploadCleanup();
  await shutdownSequence({
    stopAccepting: () => closeHttpServer(server),
    closeMcp: () => app.closeMcp(),
    closeDatabase: async () => {
      await cleanupStopped;
      await database.close();
    },
    graceMs: 5000,
  });
  clearTimeout(forced);
}

for (const signal of ['SIGTERM', 'SIGINT'] as const) {
  process.on(signal, () => {
    shutdown(signal).catch((error: unknown) => {
      logger.error({ err: error }, 'shutdown failed');
      process.exit(1);
    });
  });
}
