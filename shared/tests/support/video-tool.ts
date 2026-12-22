import { randomUUID } from 'node:crypto';
import type { Client } from '@modelcontextprotocol/client';
import { count, eq } from 'drizzle-orm';
import { expect } from 'vitest';
import type { Database } from '../../src/db/client.ts';
import { videoJobs } from '../../src/db/schema.ts';
import type { VideoModel } from '../../src/openrouter/catalog.ts';
import { createModelCatalog, type ModelCatalog } from '../../src/openrouter/catalog-cache.ts';
import {
  createFakeOpenRouterClient,
  type FakeOpenRouterClient,
  type FakeSubmitAnswer,
  fakeModelIds,
  fakeVideoModels,
} from '../../src/openrouter/fake.ts';
import type { UploadService } from '../../src/uploads/service.ts';
import { createUserService } from '../../src/users/service.ts';
import { createVideoJobService } from '../../src/videos/video-jobs.ts';
import { adminToken, buildTestApp, type TestApp, testModelPolicy, testOrigin } from './app.ts';
import { type CapturedLog, captureLog } from './log.ts';
import { connectClient } from './mcp.ts';
import {
  syntheticOpenRouterKey,
  textVideoModel,
  textVideoPrompt,
  videoJobRefusals,
  videoKeyStore,
  videoUploads,
} from './video-jobs.ts';

// What the specs of generate_video and list_video_models share: an app whose tools run on a real video job service
// over a test database and the fake provider, users signed in with a token, calls through a real MCP client, and
// the refusal texts the caller sees. No value here is a real credential, and nothing calls a network.

/** The models of the fake catalog that list_video_models offers, in catalog order. */
export const offeredFakeModelIds: readonly string[] = [
  fakeModelIds.textVideo,
  fakeModelIds.frameVideo,
  fakeModelIds.firstFrameVideo,
  fakeModelIds.referenceVideo,
];

/** A text model whose catalog entry declares durations but no resolutions. */
export const nullResolutionModel: VideoModel = {
  id: 'fixture/no-resolution-video',
  name: 'Fixture: No Resolution Video',
  inputs: ['text'],
  frameRoles: [],
  durations: [4, 8],
  resolutions: null,
  aspectRatios: ['16:9'],
  sizes: null,
  audio: false,
};

/** A text model whose catalog entry declares durations and resolutions but no aspect ratios. */
export const nullAspectRatioModel: VideoModel = {
  id: 'fixture/no-aspect-ratio-video',
  name: 'Fixture: No Aspect Ratio Video',
  inputs: ['text'],
  frameRoles: [],
  durations: [6],
  resolutions: ['1080p'],
  aspectRatios: null,
  sizes: null,
  audio: false,
};

export interface VideoToolAppOptions {
  mediaProvider?: 'fake' | 'openrouter';
  /** The catalog the default model catalog serves. The fake catalog unless given. */
  models?: readonly VideoModel[];
  /** Replaces the default model catalog, `models` then unused. */
  modelCatalog?: ModelCatalog;
  generationLimitTotal?: number;
  /** How the fake answers each submission. It accepts unless given. */
  submitVideo?: FakeSubmitAnswer;
  /** The upload service the tool and the video job service share. `videoUploads(db)` unless given. */
  uploads?: UploadService;
}

/**
 * The app over `db` with the generate_video tool on a real video job service: per-user limit 1, total limit
 * `generationLimitTotal` (100 unless given), the fake provider, the synthetic key store, `uploads` (in-memory ones
 * unless given), and the fixture model policy. `fake` records each submission; `log` is the app's own log.
 */
export function videoToolApp(
  db: Database,
  options: VideoToolAppOptions = {},
): { app: TestApp; fake: FakeOpenRouterClient; log: CapturedLog } {
  const mediaProvider = options.mediaProvider ?? 'fake';
  const fake = createFakeOpenRouterClient(
    options.submitVideo === undefined ? {} : { submitVideo: options.submitVideo },
  );
  const keyStore = videoKeyStore(db);
  const models = options.models ?? fakeVideoModels;
  const uploads = options.uploads ?? videoUploads(db);
  const videoJobService = createVideoJobService(db, {
    config: { mediaProvider, generationLimitPerUser: 1, generationLimitTotal: options.generationLimitTotal ?? 100 },
    openRouter: fake,
    keyStore,
    uploads,
  });
  const { app, log } = buildTestApp({
    config: { mediaProvider, adminBearerToken: adminToken, publicOrigin: testOrigin },
    users: createUserService(db),
    keyStore,
    openRouter: fake,
    uploads,
    videoJobs: videoJobService,
    modelCatalog: options.modelCatalog ?? { models: async () => models },
    modelPolicy: testModelPolicy,
  });
  return { app, fake, log };
}

/**
 * `uploads`, whose `inspect` signals `arrived`, then waits for `release()`: before it reads, or after it has read.
 * Held after the read, it answers what it read then, a refusal too. After the release every call passes at once.
 */
export function holdInspect(
  uploads: UploadService,
  when: 'before' | 'after',
): { uploads: UploadService; arrived: Promise<void>; release: () => void } {
  const arrival = Promise.withResolvers<void>();
  const gate = Promise.withResolvers<void>();
  const hold = async () => {
    arrival.resolve();
    await gate.promise;
  };
  return {
    uploads: {
      ...uploads,
      inspect: async (userId, reference) => {
        if (when === 'before') {
          await hold();
          return uploads.inspect(userId, reference);
        }
        const [read] = await Promise.allSettled([uploads.inspect(userId, reference)]);
        await hold();
        if (read.status === 'rejected') throw read.reason;
        return read.value;
      },
    },
    arrived: arrival.promise,
    release: () => gate.resolve(),
  };
}

/** A real model catalog whose every refresh fails, so it has no usable copy. Its own log is `log`. */
export function failingModelCatalog(): { catalog: ModelCatalog; log: CapturedLog } {
  const log = captureLog();
  const catalog = createModelCatalog({
    client: {
      listVideoModels: async () => {
        throw new Error('down');
      },
    },
    ttlMs: 60_000,
    maxStaleMs: 60_000,
    logger: log.logger,
  });
  return { catalog, log };
}

/** A catalog serving `models` (the fake catalog unless given) that counts how often it was read. */
export function countingModelCatalog(models: readonly VideoModel[] = fakeVideoModels): {
  catalog: ModelCatalog;
  reads: () => number;
} {
  let reads = 0;
  return {
    catalog: {
      models: async () => {
        reads += 1;
        return models;
      },
    },
    reads: () => reads,
  };
}

/** A new active user and its MCP token; with a stored synthetic key unless `withKey` is false. */
export async function createToolUser(
  db: Database,
  { withKey = true }: { withKey?: boolean } = {},
): Promise<{ userId: string; token: string }> {
  const { user, token } = await createUserService(db).create(`Tool user ${randomUUID()}`);
  if (withKey) await videoKeyStore(db).change(user.id, 'initial', syntheticOpenRouterKey);
  return { userId: user.id, token };
}

export type ToolResult = Awaited<ReturnType<Client['callTool']>>;

/**
 * Calls the tool `name` with `args` through a real MCP client signed in with `token`, then closes the client. Without
 * `args` the call carries no `arguments` at all.
 */
export async function callTool(
  app: Pick<TestApp, 'fetch'>,
  token: string,
  name: string,
  args?: Record<string, unknown>,
): Promise<ToolResult> {
  const { client } = await connectClient(app, token, 'auto');
  try {
    return await client.callTool({ name, ...(args === undefined ? {} : { arguments: args }) });
  } finally {
    await client.close();
  }
}

/** As `callTool`, for generate_video. */
export const callGenerateVideo = (app: Pick<TestApp, 'fetch'>, token: string, args: Record<string, unknown>) =>
  callTool(app, token, 'generate_video', args);

/** How many `video_jobs` rows `userId` has. */
export async function videoJobRowCount(db: Database, userId: string): Promise<number> {
  const [row] = await db.select({ rows: count() }).from(videoJobs).where(eq(videoJobs.userId, userId));
  return row?.rows ?? 0;
}

/** A request ID no other case uses. */
export const newRequestId = (prefix = 'video') => `${prefix}-${randomUUID()}`;

/** A complete text request for the fixture text model: 5 seconds, 720p, 16:9, no audio field. */
export function completeTextArgs(requestId: string, overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    request_id: requestId,
    prompt: textVideoPrompt,
    model: textVideoModel,
    duration: 5,
    resolution: '720p',
    aspect_ratio: '16:9',
    ...overrides,
  };
}

/**
 * A complete request that names `images`, in the order given: 5 seconds, 720p, 16:9, no audio field, and no model, so
 * the default for the kind of input is used.
 */
export function completeImageArgs(
  requestId: string,
  images: readonly string[],
  overrides: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    request_id: requestId,
    prompt: textVideoPrompt,
    images,
    duration: 5,
    resolution: '720p',
    aspect_ratio: '16:9',
    ...overrides,
  };
}

/** Asserts a successful reply whose text is the JSON of its structured content, and returns that content. */
export function expectToolReply(result: ToolResult): Record<string, unknown> {
  expect(result.isError).toBeFalsy();
  const reply = result.structuredContent as Record<string, unknown>;
  expect(reply).toBeDefined();
  expect(result.content).toHaveLength(1);
  const [content] = result.content as { type: string; text: string }[];
  expect(content?.type).toBe('text');
  expect(JSON.parse(content?.text ?? 'null')).toEqual(reply);
  return reply;
}

/** Asserts an error reply whose one text is `text`, or starts with it when `text` is a `{ startsWith }`. */
export function expectToolRefusal(result: ToolResult, text: string | { startsWith: string }): void {
  expect(result.isError).toBe(true);
  expect(result.structuredContent).toBeUndefined();
  expect(result.content).toHaveLength(1);
  const [content] = result.content as { type: string; text: string }[];
  expect(content?.type).toBe('text');
  if (typeof text === 'string') expect(content?.text).toBe(text);
  else expect(content?.text.startsWith(text.startsWith)).toBe(true);
}

/** The texts the caller of generate_video sees for each refusal. */
export const generateVideoRefusals = {
  schema: { startsWith: 'Input validation error: Invalid arguments for tool generate_video:' },
  blankPrompt: 'The prompt must not be blank. Nothing was reserved or submitted.',
  duplicateReference: 'An upload reference is given more than once. Nothing was reserved or submitted.',
  uploadUnavailable: 'Upload reference is unavailable. Nothing was reserved or submitted.',
  conflict: 'Request ID already has different inputs. Nothing was reserved or submitted.',
  catalogUnavailable:
    'The video model catalog is unavailable right now, so the request was not validated and nothing was submitted. Try again shortly. Nothing was reserved.',
  noKey: 'Set your OpenRouter key first. Nothing was reserved. Nothing was submitted.',
  // The tool passes these two on unchanged.
  perUserLimit: (limit: number) => videoJobRefusals.perUserLimit(limit).message,
  totalLimit: (limit: number) => videoJobRefusals.totalLimit(limit).message,
  /** A refusal of `resolveVideoRequest`, whose text ends `Nothing was submitted: ...`, as the caller sees it. */
  resolver: (reason: string, list: string) =>
    `${reason} ${list} Nothing was submitted: choose a model and settings, then try again. Nothing was reserved.`,
  noResolutions: (model: string, list: string) =>
    `The catalog declares no resolutions for ${model}, so no resolution can be confirmed. ${list} Nothing was reserved or submitted.`,
} as const;

/** The list a refusal gives of the catalog's models that support the request. */
export const supportingModels = (ids: readonly string[]) =>
  ids.length === 0
    ? 'No model in the catalog supports this combination of inputs and settings.'
    : `Models in the catalog that support this request: ${ids.join(', ')}.`;

/** The note of a reply whose job the provider may run without audio being requested from a model that may add it. */
export const audioNote = 'Audio was not requested, but a silent result is not guaranteed.';
export const aspectRatioNote = 'The provider chooses the aspect ratio.';
export const fixtureSubmittedMeaning =
  'Accepted. This is a fixture job: it completes 5 seconds after acceptance and makes no video.';
export const openrouterSubmittedMeaning = 'Accepted by the provider. The video cannot be retrieved yet.';
export const optionsMeaning =
  'Nothing was reserved or submitted. Choose a duration and a resolution from these options, then send the confirmed request under a new request ID.';
