import { type AppDependencies, createApp } from '../../src/app.ts';
import { issueToken } from '../../src/auth/secrets.ts';
import type { SettingsAccess } from '../../src/auth/settings-access.ts';
import type { ModelCatalog } from '../../src/openrouter/catalog-cache.ts';
import { createFakeOpenRouterClient } from '../../src/openrouter/fake.ts';
import type { KeyStore } from '../../src/openrouter/key-store.ts';
import { type ModelPolicy, selectModelPolicy } from '../../src/openrouter/provider.ts';
import type { UploadService } from '../../src/uploads/service.ts';
import type { UserService } from '../../src/users/service.ts';
import type { FixtureJobService } from '../../src/videos/fixture-jobs.ts';
import { createPlaybackSigner } from '../../src/videos/playback-links.ts';
import type { VideoJobService } from '../../src/videos/video-jobs.ts';
import { type CapturedLog, captureLog } from './log.ts';

export type TestApp = ReturnType<typeof createApp>;

export const adminToken = 'A'.repeat(43);
/** The one token the stub user service accepts. */
export const userToken = issueToken().token;
export const principal = { userId: '6f1c2f0e-9a53-4b0b-8d0e-0c7a5b1e2d3f', label: 'Synthetic user' };

/** Stands in for a dependency the test does not reach. */
export const unused = () => Promise.reject(new Error('not used in this test'));

/** Knows a single user, `principal`, signed in with `userToken`, and has no others to list. */
export const stubUsers: UserService = {
  create: unused,
  list: async () => [],
  rotateToken: unused,
  revoke: unused,
  authenticate: async (token) => (token === userToken ? principal : null),
};

export const stubFixtureJobs: FixtureJobService = { submit: unused, lookup: unused, findByRequestId: unused };

export const stubUploads: UploadService = {
  issueGrant: unused,
  isGrantEligible: unused,
  saveUpload: unused,
  inspect: unused,
  claim: unused,
  readClaimed: unused,
  releaseConsumed: unused,
  releaseClaimConsumed: unused,
  cleanup: unused,
};

export const stubKeyStore: KeyStore = { status: unused, readCurrent: unused, change: unused, readForJob: unused };

export const stubVideoJobs: VideoJobService = { lookup: unused, reserve: unused, start: unused };

export const stubModelCatalog: ModelCatalog = { models: unused };

/** The fake's model policy with nothing configured: the fixture defaults and the fixture reference model. */
export const testModelPolicy: ModelPolicy = selectModelPolicy({
  mediaProvider: 'fake',
  videoDefaultModels: { text: null, image: null, reference: null },
  videoReferenceModels: [],
});

export const stubSettingsAccess: SettingsAccess = {
  issueGrant: unused,
  redeemGrant: unused,
  authenticateSession: unused,
};

/** Signs playback links under a fixed synthetic secret, the same one the test app verifies with. */
export const testPlaybackSigner = createPlaybackSigner('synthetic-playback-signing-secret-for-tests-only');

/** Stands in for the fixture MP4: 100 distinct bytes, so a wrong range shows. */
export const testFixtureVideo = Uint8Array.from({ length: 100 }, (_, index) => index);

/** Config validation owns the origin rules, so a test origin needs no TLS. */
export const testOrigin = 'http://media.test';

/**
 * The app with test defaults, each of which an override replaces.
 * `log` reads the default logger, so it stays empty when the test supplies its own.
 */
export function buildTestApp(overrides: Partial<AppDependencies> = {}): { app: TestApp; log: CapturedLog } {
  const log = captureLog();
  const app = createApp({
    config: { mediaProvider: 'fake', adminBearerToken: adminToken, publicOrigin: testOrigin },
    logger: log.logger,
    checkReadiness: async () => ({ ready: true }),
    users: stubUsers,
    fixtureJobs: stubFixtureJobs,
    keyStore: stubKeyStore,
    settingsAccess: stubSettingsAccess,
    openRouter: createFakeOpenRouterClient(),
    uploads: stubUploads,
    playbackSigner: testPlaybackSigner,
    fixtureVideo: testFixtureVideo,
    // The config above is fixture mode without storage settings, so uploads live in memory.
    uploadStorage: 'memory',
    videoJobs: stubVideoJobs,
    modelCatalog: stubModelCatalog,
    modelPolicy: testModelPolicy,
    ...overrides,
  });
  return { app, log };
}
