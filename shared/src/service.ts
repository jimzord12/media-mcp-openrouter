import { createApp } from './app.ts';
import { createSettingsAccess } from './auth/settings-access.ts';
import type { Config } from './config.ts';
import { createReadinessCheck, type DatabaseHandle, expectedMigrationCount } from './db/client.ts';
import type { Logger } from './logger.ts';
import { createKeyStore } from './openrouter/key-store.ts';
import { selectOpenRouterClient } from './openrouter/provider.ts';
import { createUploadObjectStore, type UploadObjectStore } from './uploads/objects.ts';
import { createUploadService } from './uploads/service.ts';
import { createUserService } from './users/service.ts';
import { hasActiveVideoJobs } from './videos/active-jobs.ts';
import { createFixtureJobService } from './videos/fixture-jobs.ts';
import { loadFixtureVideo } from './videos/fixture-video.ts';
import { createPlaybackSigner } from './videos/playback-links.ts';
import { createVideoJobService } from './videos/video-jobs.ts';

export interface ServiceResources {
  logger: Logger;
  database: DatabaseHandle;
  /** The fetch the real OpenRouter client calls. The global one unless a test replaces it. */
  fetch?: typeof globalThis.fetch;
  /** The store uploads keep their bytes in. Built from the config unless a test injects one. */
  uploadObjects?: UploadObjectStore;
  /** The clock every service reads. The real one unless a test injects one. */
  now?: () => Date;
}

/**
 * Builds the app and the services it runs on from a loaded config. It listens on nothing and
 * installs no handlers, so `main.ts` owns the process and a test can build the same wiring.
 * It holds no state of its own: a job lives only in its row, so a second service on the same
 * database sees it as the first left it.
 */
export async function createService(
  config: Config,
  { logger, database, fetch = globalThis.fetch, uploadObjects, now = () => new Date() }: ServiceResources,
) {
  const store = uploadObjects ?? createUploadObjectStore(config);
  const uploads = createUploadService(database.db, store, {
    now,
    unclaimedTtlMs: config.uploadUnclaimedTtlMs,
    tempByteLimit: config.uploadTempByteLimit,
  });
  const keyStore = createKeyStore(database.db, {
    encryptionSecret: config.openrouterKeyEncryptionSecret,
    hasActiveJobs: hasActiveVideoJobs(now),
  });
  const openRouter = selectOpenRouterClient(config.mediaProvider, fetch);
  // The app does not use it yet (TASK-66.6).
  const videoJobs = createVideoJobService(database.db, { config, openRouter, keyStore, uploads, now });

  const app = createApp({
    config,
    logger,
    checkReadiness: createReadinessCheck(database.db, await expectedMigrationCount()),
    users: createUserService(database.db),
    fixtureJobs: createFixtureJobService(database.db),
    keyStore,
    settingsAccess: createSettingsAccess(database.db),
    openRouter,
    uploads,
    uploadStorage: store.kind,
    playbackSigner: createPlaybackSigner(config.playbackSigningSecret),
    fixtureVideo: await loadFixtureVideo(),
  });

  return { app, uploads, videoJobs };
}
