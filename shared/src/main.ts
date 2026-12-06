import { serve } from '@hono/node-server';
import { createApp } from './app.ts';
import { createSettingsAccess } from './auth/settings-access.ts';
import { loadConfig } from './config.ts';
import { connectDatabase, createReadinessCheck, expectedMigrationCount } from './db/client.ts';
import { createLogger } from './logger.ts';
import { createKeyStore, noActiveJobs } from './openrouter/key-store.ts';
import { selectOpenRouterClient } from './openrouter/provider.ts';
import { closeHttpServer, shutdownSequence } from './shutdown.ts';
import { startUploadCleanup } from './uploads/cleanup.ts';
import { createUploadObjectStore } from './uploads/objects.ts';
import { createUploadService } from './uploads/service.ts';
import { createUserService } from './users/service.ts';
import { createFixtureJobService } from './videos/fixture-jobs.ts';
import { loadFixtureVideo } from './videos/fixture-video.ts';
import { createPlaybackSigner } from './videos/playback-links.ts';

const config = loadConfig();
const logger = createLogger(config);
const database = connectDatabase(config);
database.pool.on('error', (error) => logger.error({ err: error }, 'idle database connection failed'));

const uploads = createUploadService(database.db, createUploadObjectStore(config), {
  unclaimedTtlMs: config.uploadUnclaimedTtlMs,
  tempByteLimit: config.uploadTempByteLimit,
});

const app = createApp({
  config,
  logger,
  checkReadiness: createReadinessCheck(database.db, await expectedMigrationCount()),
  users: createUserService(database.db),
  fixtureJobs: createFixtureJobService(database.db),
  keyStore: createKeyStore(database.db, {
    encryptionSecret: config.openrouterKeyEncryptionSecret,
    hasActiveJobs: noActiveJobs,
  }),
  settingsAccess: createSettingsAccess(database.db),
  openRouter: selectOpenRouterClient(config.mediaProvider, fetch),
  uploads,
  playbackSigner: createPlaybackSigner(config.playbackSigningSecret),
  fixtureVideo: await loadFixtureVideo(),
});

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
