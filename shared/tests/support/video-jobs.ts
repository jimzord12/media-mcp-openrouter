import { createHash, randomUUID } from 'node:crypto';
import { eq } from 'drizzle-orm';
import pg from 'pg';
import sharp from 'sharp';
import { expect } from 'vitest';
import type { Database } from '../../src/db/client.ts';
import {
  type NewVideoJob,
  uploads as uploadRows,
  users,
  type VideoJob,
  type VideoJobStatus,
  videoJobs,
} from '../../src/db/schema.ts';
import { AppError } from '../../src/errors.ts';
import type { VideoSubmission } from '../../src/openrouter/client.ts';
import { createKeyStore, type KeyStore, type KeyStoreTestHooks } from '../../src/openrouter/key-store.ts';
import { type ValidatedUploadImage, validateUploadImage } from '../../src/uploads/image.ts';
import { createFakeUploadObjectStore, type UploadObjectStore } from '../../src/uploads/objects.ts';
import {
  createUploadService,
  type UploadMetadata,
  type UploadRole,
  type UploadService,
} from '../../src/uploads/service.ts';
import { createUserService } from '../../src/users/service.ts';
import { hasActiveVideoJobs } from '../../src/videos/active-jobs.ts';
import type { VideoRequestInput } from '../../src/videos/fingerprint.ts';
import type { VideoJobReservation, VideoJobSettings } from '../../src/videos/video-jobs.ts';
import { encryptionSecret } from './config.ts';

// What the video job specs share: users with a stored synthetic key, builders of text and image reservations, the
// service's refusals, seeded rows of every status, seeded uploads and what holds them, and a barrier that holds
// concurrent calls at a test hook. No value here is a real credential.

/** A synthetic OpenRouter key. It is stored encrypted and never sent anywhere. */
export const syntheticOpenRouterKey = `sk-or-v1-fixture${'0'.repeat(48)}`;

/**
 * The key store the video job specs store and clear keys through, with the shared synthetic encryption secret. Its
 * active-jobs check reads `options.now` (the real clock unless given); `options.hooks` are passed on when given.
 */
export function videoKeyStore(db: Database, options: { now?: () => Date; hooks?: KeyStoreTestHooks } = {}): KeyStore {
  return createKeyStore(db, {
    encryptionSecret,
    hasActiveJobs: hasActiveVideoJobs(options.now ?? (() => new Date())),
    ...(options.hooks === undefined ? {} : { hooks: options.hooks }),
  });
}

/**
 * The upload service the video job specs claim, read and release uploads through: `options.objects` (an in-memory
 * object store of its own unless given), and `options.now` (the real clock unless given).
 */
export function videoUploads(
  db: Database,
  options: { now?: () => Date; objects?: UploadObjectStore } = {},
): UploadService {
  return createUploadService(
    db,
    options.objects ?? createFakeUploadObjectStore(),
    options.now === undefined ? {} : { now: options.now },
  );
}

/** A small synthetic image of one colour. Another format, width or colour gives other bytes. */
export async function syntheticUploadImage(
  format: 'png' | 'jpeg' | 'webp' = 'png',
  { width = 6, background = '#3a7d44' }: { width?: number; background?: string } = {},
): Promise<ValidatedUploadImage> {
  const bytes = await sharp({ create: { width, height: 4, channels: 3, background } })
    .toFormat(format)
    .toBuffer();
  return validateUploadImage(bytes, `image/${format}`);
}

let defaultUploadImage: Promise<ValidatedUploadImage> | undefined;

/** The default synthetic PNG, built once. */
function uploadImage(): Promise<ValidatedUploadImage> {
  defaultUploadImage ??= syntheticUploadImage();
  return defaultUploadImage;
}

/**
 * Saves one image (`options.image`, a small synthetic PNG unless given) with `options.role` (`reference` unless
 * given) for `userId` through `uploads`, at its clock: reads the user's `token_hash`, issues a grant and spends it.
 * The upload is not claimed.
 */
export async function seedUpload(
  db: Database,
  uploads: UploadService,
  userId: string,
  options: { role?: UploadRole; image?: ValidatedUploadImage } = {},
): Promise<UploadMetadata> {
  const [user] = await db.select({ tokenHash: users.tokenHash }).from(users).where(eq(users.id, userId));
  if (!user?.tokenHash) throw new Error('The upload seed needs an active user');
  const { grant } = await uploads.issueGrant(userId, user.tokenHash);
  return uploads.saveUpload(grant, options.role ?? 'reference', options.image ?? (await uploadImage()));
}

/** As `seedUpload`, then claims the upload for `claimId` through `uploads`, at its clock. */
export async function seedClaimedUpload(
  db: Database,
  uploads: UploadService,
  { userId, claimId }: { userId: string; claimId: string },
): Promise<UploadMetadata> {
  const saved = await seedUpload(db, uploads, userId);
  return uploads.claim(userId, saved.reference, claimId);
}

/** Who holds an upload and whether it was released, as its row says. */
export interface UploadHold {
  claimId: string | null;
  consumedAt: Date | null;
  cleanupAfter: Date | null;
}

/** The hold on each of `references`, in the order given. */
export async function uploadHolds(db: Database, references: readonly string[]): Promise<UploadHold[]> {
  const holds: UploadHold[] = [];
  for (const reference of references) {
    const [hold] = await db
      .select({
        claimId: uploadRows.claimId,
        consumedAt: uploadRows.consumedAt,
        cleanupAfter: uploadRows.cleanupAfter,
      })
      .from(uploadRows)
      .where(eq(uploadRows.id, reference.replace(/^mmup_/, '')));
    if (!hold) throw new Error(`No upload row for ${reference}`);
    holds.push(hold);
  }
  return holds;
}

/** The hold of an upload the job `jobId` claimed and has not released. */
export const claimedBy = (jobId: string): UploadHold => ({ claimId: jobId, consumedAt: null, cleanupAfter: null });

/** The hold of an upload the job `jobId` claimed and released as consumed at `at`. */
export const consumedBy = (jobId: string, at: Date): UploadHold => ({
  claimId: jobId,
  consumedAt: at,
  cleanupAfter: at,
});

/** `uploads`, but releaseClaimConsumed records the job's status as `tx` sees it, releases nothing and throws `fault`. */
export function faultBeforeRelease(
  uploads: UploadService,
  fault: Error,
): { uploads: UploadService; seen: VideoJobStatus[] } {
  const seen: VideoJobStatus[] = [];
  return {
    seen,
    uploads: {
      ...uploads,
      releaseClaimConsumed: async (_userId, claimId, _at, tx) => {
        const [job] = await tx.select({ status: videoJobs.status }).from(videoJobs).where(eq(videoJobs.id, claimId));
        if (job) seen.push(job.status);
        throw fault;
      },
    },
  };
}

/** The key change's refusal while the user has an active video job, as the fields of the `AppError` it throws. */
export const activeJobsRefusal = {
  code: 'active_jobs',
  status: 409,
  expose: true,
  message: 'The OpenRouter key cannot change while video jobs are active',
} as const;

/** A new active user with no key. */
export async function createVideoUser(db: Database, label = `Video user ${randomUUID()}`): Promise<string> {
  return (await createUserService(db).create(label)).user.id;
}

/** A new active user with a stored synthetic key, and the key row's revision. */
export async function createUserWithKey(
  db: Database,
  label = `Video user ${randomUUID()}`,
): Promise<{ userId: string; keyRevision: string }> {
  const userId = await createVideoUser(db, label);
  const status = await videoKeyStore(db).change(userId, 'initial', syntheticOpenRouterKey);
  return { userId, keyRevision: status.revision };
}

/** The resolved settings of a text request. */
export const textVideoSettings: VideoJobSettings = {
  mode: 'text',
  frameImages: [],
  referenceImages: 0,
  duration: 5,
  resolution: '720p',
  aspectRatio: '16:9',
  generateAudio: false,
};

export const textVideoModel = 'fixture/text-video';
export const textVideoPrompt = 'A red fox at dawn';

/** A text reservation for `userId` under `requestId`; `input` replaces fields of the default input. */
export function textReservation(
  userId: string,
  requestId: string,
  input: Partial<VideoRequestInput> = {},
): VideoJobReservation {
  return {
    userId,
    requestId,
    input: { prompt: textVideoPrompt, ...input },
    model: textVideoModel,
    settings: textVideoSettings,
  };
}

/**
 * A reservation for `userId` under `requestId` that names `images`, in the order given, with the settings a caller
 * resolves from their roles. The prompt, model and other settings are those of `textReservation`.
 */
export function imageReservation(
  userId: string,
  requestId: string,
  images: readonly UploadMetadata[],
): VideoJobReservation {
  const roles = images.map((image) => image.role);
  const frameImages = (['first_frame', 'last_frame'] as const).filter((role) => roles.includes(role));
  return {
    ...textReservation(userId, requestId, { images: images.map((image) => image.reference) }),
    settings: {
      ...textVideoSettings,
      mode: frameImages.length > 0 ? 'image' : 'reference',
      frameImages,
      referenceImages: roles.filter((role) => role === 'reference').length,
    },
  };
}

/** A provider job ID the fake gives an accepted submission: `fixture-job-` and a v4 UUID. */
export const fixtureProviderJobId = /^fixture-job-[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

/** What the job of `textReservation` sends: the stored synthetic key, its model, prompt and settings, no images. */
export const expectedTextSubmission: VideoSubmission = {
  apiKey: syntheticOpenRouterKey,
  model: textVideoModel,
  prompt: textVideoPrompt,
  settings: {
    duration: textVideoSettings.duration,
    resolution: textVideoSettings.resolution,
    ...(textVideoSettings.aspectRatio === undefined ? {} : { aspectRatio: textVideoSettings.aspectRatio }),
    generateAudio: textVideoSettings.generateAudio,
  },
  images: [],
};

/** Each refusal of the video job service, as the fields of the `AppError` it throws. */
export const videoJobRefusals = {
  unauthorized: { code: 'unauthorized', status: 401, expose: true, message: 'Unknown or revoked user' },
  conflict: { code: 'conflict', status: 409, expose: true, message: 'Request ID already has different inputs.' },
  noKey: {
    code: 'invalid_request',
    status: 400,
    expose: true,
    message: 'Set your OpenRouter key first. Nothing was reserved.',
  },
  perUserLimit: (limit: number) => ({
    code: 'not_ready',
    status: 429,
    expose: true,
    message: `At capacity: your limit of active video jobs (${limit}) is reached. Nothing was reserved.`,
  }),
  totalLimit: (limit: number) => ({
    code: 'not_ready',
    status: 429,
    expose: true,
    message: `At capacity: the service's limit of active video jobs (${limit}) is reached. Nothing was reserved.`,
  }),
  uploadUnavailable: { code: 'not_found', status: 404, expose: true, message: 'Upload reference is unavailable' },
} as const;

/** What `attempt` rejected with, or undefined when it resolved. */
export async function rejectionOf(attempt: Promise<unknown>): Promise<unknown> {
  return attempt.then(
    () => undefined,
    (error: unknown) => error,
  );
}

/** Asserts that `attempt` rejects with an `AppError` carrying exactly `expected`'s fields. */
export async function expectRefusal(
  attempt: Promise<unknown>,
  expected: { code: string; status: number; expose: boolean; message: string },
): Promise<void> {
  const failure = await rejectionOf(attempt);
  expect(failure).toBeInstanceOf(AppError);
  expect(failure).toMatchObject(expected);
}

/** Every `video_jobs` row of `userId`. */
export async function videoJobRows(db: Database, userId: string): Promise<VideoJob[]> {
  return db.select().from(videoJobs).where(eq(videoJobs.userId, userId));
}

/** The one `video_jobs` row of `userId`. Fails when the user has none, or more than one. */
export async function onlyVideoJobRow(db: Database, userId: string): Promise<VideoJob> {
  const [row, ...others] = await videoJobRows(db, userId);
  expect(others).toEqual([]);
  if (!row) throw new Error('The user has no video job');
  return row;
}

const acceptedStatuses: readonly VideoJobStatus[] = ['submitted', 'completed'];
const finishedStatuses: readonly VideoJobStatus[] = ['completed', 'rejected'];

/**
 * Writes one `video_jobs` row that satisfies every constraint for its status (default `reserved`, provider `fake`).
 * Times default to `createdAt`, itself the real clock unless given. `overrides` win over every default.
 */
export async function seedVideoJob(
  db: Database,
  overrides: Partial<NewVideoJob> & { userId: string },
): Promise<VideoJob> {
  const status = overrides.status ?? 'reserved';
  const requestId = overrides.requestId ?? `seeded-${randomUUID()}`;
  const createdAt = overrides.createdAt ?? new Date();
  const accepted = acceptedStatuses.includes(status);
  const values: NewVideoJob = {
    id: randomUUID(),
    requestId,
    fingerprint: createHash('sha256').update(`seeded:${requestId}`).digest('hex'),
    provider: 'fake',
    status,
    keyRevision: randomUUID(),
    prompt: 'A seeded video job',
    model: textVideoModel,
    settings: textVideoSettings,
    providerJobId: accepted ? `seeded-provider-job-${randomUUID()}` : null,
    rejection: status === 'rejected' ? 'interrupted' : null,
    createdAt,
    submittedAt: accepted ? createdAt : null,
    finishedAt: finishedStatuses.includes(status) ? createdAt : null,
    ...overrides,
  };
  const [row] = await db.insert(videoJobs).values(values).returning();
  if (!row) throw new Error('The seeded video job returned no row');
  return row;
}

/** Sessions of the current database, other than the asking one, that wait on a lock. */
const lockWaitersQuery = `select count(*)::int as waiting from pg_stat_activity
  where datname = current_database() and pid <> pg_backend_pid() and wait_event_type = 'Lock'`;

/**
 * Resolves once at least `count` sessions of the database at `url` wait on a lock, checking every `pollMs` (default
 * 10) on a connection of its own; rejects when they have not within `timeoutMs` (default 5 000), saying how many did.
 */
export async function waitForLockWaiters(
  url: string,
  count: number,
  options: { timeoutMs?: number; pollMs?: number } = {},
): Promise<void> {
  const timeoutMs = options.timeoutMs ?? 5_000;
  const pollMs = options.pollMs ?? 10;
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  try {
    const started = Date.now();
    for (;;) {
      const result = await client.query<{ waiting: number }>(lockWaitersQuery);
      const waiting = result.rows[0]?.waiting ?? 0;
      if (waiting >= count) return;
      if (Date.now() - started >= timeoutMs) {
        throw new Error(`Lock waiters: ${waiting} of ${count} within ${timeoutMs} ms`);
      }
      await new Promise((resolve) => setTimeout(resolve, pollMs));
    }
  } finally {
    await client.end();
  }
}

export interface LockBarrier {
  /**
   * The test hook, for a reservation's or a key change's hook alike: counts this arrival, then waits until the gate
   * opens. Rejects when the barrier fails.
   */
  readonly arrive: (context: { userId: string }) => Promise<void>;
  /** How many calls reached the hook so far. */
  arrivals(): number;
  /** Stops the poller and ends its connection. A gate still closed then fails, so no arrival waits for ever. */
  close(): Promise<void>;
}

/**
 * A barrier for `parties` concurrent calls. Each hook arrival waits on one shared gate. A poller on its own connection
 * counts the sessions waiting on a lock every `pollMs`, and opens the gate once arrivals plus waiters reach `parties`;
 * later arrivals pass at once. When the gate has not opened within `timeoutMs`, every waiting and later arrival
 * rejects with an error that says how many arrived and how many waited.
 */
export async function createLockBarrier(
  url: string,
  parties: number,
  options: { timeoutMs?: number; pollMs?: number } = {},
): Promise<LockBarrier> {
  const timeoutMs = options.timeoutMs ?? 10_000;
  const pollMs = options.pollMs ?? 20;
  const client = new pg.Client({ connectionString: url });
  await client.connect();

  let arrived = 0;
  let open = false;
  let failure: Error | null = null;
  let stopped = false;
  let release: () => void = () => {};
  let reject: (error: Error) => void = () => {};
  const gate = new Promise<void>((resolve, fail) => {
    release = resolve;
    reject = fail;
  });
  // A failed gate with no arrival waiting on it must not be reported as unhandled.
  gate.catch(() => {});

  function failWith(error: Error): void {
    if (open || failure !== null) return;
    failure = error;
    reject(error);
  }

  const started = Date.now();
  const poller = (async () => {
    let waiting = 0;
    while (!stopped && !open && failure === null) {
      const result = await client.query<{ waiting: number }>(lockWaitersQuery);
      waiting = result.rows[0]?.waiting ?? 0;
      if (arrived + waiting >= parties) {
        open = true;
        release();
        return;
      }
      if (Date.now() - started >= timeoutMs) {
        failWith(
          new Error(
            `Barrier for ${parties} calls did not open within ${timeoutMs} ms: ` +
              `${arrived} arrived at the hook and ${waiting} waited on a lock`,
          ),
        );
        return;
      }
      await new Promise((resolve) => setTimeout(resolve, pollMs));
    }
  })().catch((error: unknown) => {
    failWith(new Error('Barrier poller failed', { cause: error }));
  });

  return {
    arrive: async () => {
      arrived += 1;
      if (open) return;
      if (failure !== null) throw failure;
      await gate;
    },
    arrivals: () => arrived,
    close: async () => {
      stopped = true;
      await poller;
      failWith(new Error(`Barrier for ${parties} calls closed before it opened`));
      await client.end();
    },
  };
}

/**
 * Resolves once `count` calls have arrived at `barrier`'s hook, checking every `pollMs` (default 10); rejects when they
 * have not within `timeoutMs` (default 10 000), so a test that starts one side after the other never hangs.
 */
export async function waitForArrivals(
  barrier: LockBarrier,
  count: number,
  options: { timeoutMs?: number; pollMs?: number } = {},
): Promise<void> {
  const timeoutMs = options.timeoutMs ?? 10_000;
  const pollMs = options.pollMs ?? 10;
  const started = Date.now();
  while (barrier.arrivals() < count) {
    if (Date.now() - started >= timeoutMs) {
      throw new Error(`Barrier: ${barrier.arrivals()} of ${count} arrivals within ${timeoutMs} ms`);
    }
    await new Promise((resolve) => setTimeout(resolve, pollMs));
  }
}
