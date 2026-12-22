import { type AuthInfo, createMcpHandler, type McpHttpHandler, McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';
import type { SettingsAccess } from '../auth/settings-access.ts';
import type { Config } from '../config.ts';
import { AppError } from '../errors.ts';
import type { Logger } from '../logger.ts';
import type { ModelCatalog } from '../openrouter/catalog-cache.ts';
import type { OpenRouterClient } from '../openrouter/client.ts';
import type { KeyStore } from '../openrouter/key-store.ts';
import { registerKeyTools } from '../openrouter/tools.ts';
import type { UploadStorageKind } from '../uploads/objects.ts';
import type { UploadService } from '../uploads/service.ts';
import { registerUploadTools } from '../uploads/tools.ts';
import type { Principal } from '../users/service.ts';
import type { ModelPolicy } from '../videos/capabilities.ts';
import type { FixtureJobService } from '../videos/fixture-jobs.ts';
import { registerGenerateVideoTool } from '../videos/generate-tool.ts';
import { registerListVideoModelsTool } from '../videos/models-tool.ts';
import type { PlaybackSigner } from '../videos/playback-links.ts';
import { registerVideoTools } from '../videos/tools.ts';
import type { VideoJobService } from '../videos/video-jobs.ts';
import { guarded, jsonResult } from './tools.ts';

export const serverInfo = { name: 'media-mcp-shared', version: '0.1.0' } as const;

export interface McpDependencies {
  config: Pick<Config, 'mediaProvider' | 'publicOrigin'>;
  logger: Logger;
  fixtureJobs: FixtureJobService;
  keyStore: KeyStore;
  settingsAccess: SettingsAccess;
  openRouter: OpenRouterClient;
  uploads: UploadService;
  uploadStorage: UploadStorageKind;
  playbackSigner: PlaybackSigner;
  /** The clock playback links are issued against, shared with the playback route. */
  now: () => Date;
  videoJobs: VideoJobService;
  modelCatalog: ModelCatalog;
  modelPolicy: ModelPolicy;
}

const callerSchema = z.object({
  principal: z.object({ userId: z.uuid(), label: z.string() }),
  requestId: z.string(),
  mcpTokenHash: z.string().regex(/^[0-9a-f]{64}$/),
});
type Caller = z.infer<typeof callerSchema>;

/** The verified caller travels to the MCP layer as auth info. The token itself is left behind. */
export function principalAuthInfo(principal: Principal, requestId: string, mcpTokenHash: string): AuthInfo {
  return { token: '[redacted]', clientId: principal.userId, scopes: [], extra: { principal, requestId, mcpTokenHash } };
}

function callerFrom(authInfo: AuthInfo | undefined): Caller {
  const parsed = callerSchema.safeParse(authInfo?.extra);
  // The route authenticates before dispatch, so a missing principal is a wiring fault, never a guest.
  if (!parsed.success) throw new AppError('unauthorized', 'Unauthorized', { status: 401, expose: true });
  return parsed.data;
}

/**
 * One definition serves both the 2026-07-28 revision and the stateless 2025-era fallback.
 * This file owns the transport and the two service-level tools. Each feature module
 * registers its own tools through a `register...Tools` function.
 */
function buildServer(deps: McpDependencies, { principal, requestId, mcpTokenHash }: Caller): McpServer {
  const server = new McpServer(serverInfo);
  const logger = deps.logger.child({ requestId, userId: principal.userId });

  server.registerTool(
    'get_service_info',
    {
      title: 'Service information',
      description:
        'Report the Media MCP service name, version, whether generation runs against the fake provider or OpenRouter, and which upload storage it uses.',
      inputSchema: z.object({}),
      annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
    },
    guarded(logger, 'get_service_info', async () =>
      jsonResult({
        ...serverInfo,
        provider_mode: deps.config.mediaProvider,
        upload_storage: deps.uploadStorage,
      }),
    ),
  );

  server.registerTool(
    'get_account',
    {
      title: 'Your account',
      description: 'Report which provisioned Media MCP account this connection is signed in as.',
      inputSchema: z.object({}),
      annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
    },
    guarded(logger, 'get_account', async () => jsonResult({ user_id: principal.userId, label: principal.label })),
  );

  registerVideoTools(server, {
    fixtureJobs: deps.fixtureJobs,
    playbackSigner: deps.playbackSigner,
    publicOrigin: deps.config.publicOrigin,
    now: deps.now,
    logger,
    principal,
  });
  registerKeyTools(server, {
    keyStore: deps.keyStore,
    settingsAccess: deps.settingsAccess,
    openRouter: deps.openRouter,
    config: deps.config,
    logger,
    principal,
  });
  registerUploadTools(server, {
    uploads: deps.uploads,
    publicOrigin: deps.config.publicOrigin,
    logger,
    principal,
    mcpTokenHash,
  });
  registerGenerateVideoTool(server, {
    videoJobs: deps.videoJobs,
    uploads: deps.uploads,
    modelCatalog: deps.modelCatalog,
    modelPolicy: deps.modelPolicy,
    logger,
    principal,
  });
  registerListVideoModelsTool(server, { modelCatalog: deps.modelCatalog, modelPolicy: deps.modelPolicy, logger });

  return server;
}

export function createMcpEndpoint(deps: McpDependencies): McpHttpHandler {
  return createMcpHandler((ctx) => buildServer(deps, callerFrom(ctx.authInfo)), {
    legacy: 'stateless',
    maxRequestBodySize: 1024 * 1024,
    onerror: (error) => deps.logger.warn({ err: error }, 'mcp request rejected'),
  });
}
