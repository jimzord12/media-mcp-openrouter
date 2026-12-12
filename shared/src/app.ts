import { randomUUID } from 'node:crypto';
import { Hono } from 'hono';
import { secureHeaders } from 'hono/secure-headers';
import { createAdminRoutes } from './admin/routes.ts';
import { rejectCallerIdentity, requireUser } from './auth/middleware.ts';
import type { SettingsAccess } from './auth/settings-access.ts';
import type { Config } from './config.ts';
import type { Readiness } from './db/client.ts';
import { AppError } from './errors.ts';
import type { AppEnv, UserEnv } from './http/env.ts';
import type { Logger } from './logger.ts';
import { createMcpEndpoint, principalAuthInfo } from './mcp/server.ts';
import type { ModelCatalog } from './openrouter/catalog-cache.ts';
import type { OpenRouterClient } from './openrouter/client.ts';
import type { KeyStore } from './openrouter/key-store.ts';
import { createSettingsRoutes } from './openrouter/settings-routes.ts';
import type { UploadStorageKind } from './uploads/objects.ts';
import { createUploadRoutes } from './uploads/routes.ts';
import type { UploadService } from './uploads/service.ts';
import type { UserService } from './users/service.ts';
import type { ModelPolicy } from './videos/capabilities.ts';
import type { FixtureJobService } from './videos/fixture-jobs.ts';
import type { PlaybackSigner } from './videos/playback-links.ts';
import { createPlaybackRoutes } from './videos/playback-routes.ts';
import type { VideoJobService } from './videos/video-jobs.ts';

export interface AppDependencies {
  config: Pick<Config, 'mediaProvider' | 'adminBearerToken' | 'publicOrigin'>;
  logger: Logger;
  checkReadiness: () => Promise<Readiness>;
  users: UserService;
  fixtureJobs: FixtureJobService;
  keyStore: KeyStore;
  settingsAccess: SettingsAccess;
  openRouter: OpenRouterClient;
  uploads: UploadService;
  /** The kind of store `uploads` keeps its bytes in, as `get_service_info` reports it. */
  uploadStorage: UploadStorageKind;
  playbackSigner: PlaybackSigner;
  fixtureVideo: Uint8Array<ArrayBuffer>;
  videoJobs: VideoJobService;
  modelCatalog: ModelCatalog;
  modelPolicy: ModelPolicy;
  /** The clock playback links are issued and checked against. The real one unless a test stops it. */
  now?: () => Date;
}

const requestIdPattern = /^[A-Za-z0-9._-]{1,64}$/;

export function createApp(deps: AppDependencies) {
  const { config, logger, checkReadiness, users } = deps;
  const app = new Hono<AppEnv>();
  const now = deps.now ?? (() => new Date());
  const mcp = createMcpEndpoint({
    config,
    logger,
    fixtureJobs: deps.fixtureJobs,
    keyStore: deps.keyStore,
    settingsAccess: deps.settingsAccess,
    openRouter: deps.openRouter,
    uploads: deps.uploads,
    uploadStorage: deps.uploadStorage,
    playbackSigner: deps.playbackSigner,
    now,
    videoJobs: deps.videoJobs,
    modelCatalog: deps.modelCatalog,
    modelPolicy: deps.modelPolicy,
  });

  // Hono's defaults, all response headers that only browsers act on, so MCP clients are unaffected.
  // A header a route sets itself wins: the settings pages bring their own policy and framing rules.
  app.use(secureHeaders({ overwrite: false }));

  app.use(async (c, next) => {
    const supplied = c.req.header('x-request-id');
    const requestId = supplied && requestIdPattern.test(supplied) ? supplied : randomUUID();
    const requestLogger = logger.child({ requestId });
    c.set('requestId', requestId);
    c.set('logger', requestLogger);
    const started = performance.now();
    await next();
    c.header('x-request-id', requestId);
    // The path is logged without its query string, which can carry signed-link credentials.
    requestLogger.info(
      { method: c.req.method, path: c.req.path, status: c.res.status, ms: Math.round(performance.now() - started) },
      'request',
    );
  });

  app.use(rejectCallerIdentity);

  app.get('/healthz', (c) => c.json({ status: 'ok' }));

  app.get('/readyz', async (c) => {
    const readiness = await checkReadiness();
    if (readiness.ready) return c.json({ status: 'ready' });
    // The reason goes to the log only: this route is public, and the body would tell any caller about the database.
    c.get('logger').warn({ reason: readiness.reason }, 'not ready');
    return c.json({ status: 'not_ready' }, 503);
  });

  app.route('/admin', createAdminRoutes(users, config.adminBearerToken));
  app.route('/uploads', createUploadRoutes(deps.uploads, config.publicOrigin));
  // The signed link is the authorization, so this sits outside `requireUser`.
  app.route(
    '/playback',
    createPlaybackRoutes({
      fixtureJobs: deps.fixtureJobs,
      signer: deps.playbackSigner,
      video: deps.fixtureVideo,
      now,
    }),
  );

  app.route(
    '/settings',
    createSettingsRoutes({
      config,
      keyStore: deps.keyStore,
      settingsAccess: deps.settingsAccess,
      openRouter: deps.openRouter,
    }),
  );

  const userRoutes = new Hono<UserEnv>();
  userRoutes.use(requireUser(users));
  userRoutes.all('/', (c) => {
    c.header('Cache-Control', 'private, no-store');
    return mcp.fetch(c.req.raw, {
      authInfo: principalAuthInfo(c.get('principal'), c.get('requestId'), c.get('mcpTokenHash')),
    });
  });
  app.route('/mcp', userRoutes);

  app.notFound((c) => c.json({ error: { code: 'not_found', message: 'Not found' } }, 404));

  app.onError((error, c) => {
    const known = error instanceof AppError ? error : undefined;
    const status = known?.status ?? 500;
    const requestLogger = c.get('logger') ?? logger;
    if (status >= 500) requestLogger.error({ err: error, code: known?.code ?? 'internal' }, 'request failed');
    else requestLogger.info({ code: known?.code }, 'request refused');
    const message = known?.expose ? known.message : 'Media service unavailable';
    return c.json({ error: { code: known?.code ?? 'internal', message } }, status);
  });

  return Object.assign(app, { closeMcp: () => mcp.close() });
}
