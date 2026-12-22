import { randomUUID } from 'node:crypto';
import { and, count, eq, sql } from 'drizzle-orm';
import type { Config } from '../config.ts';
import type { Database } from '../db/client.ts';
import { openrouterKeys, users, type VideoJob, videoJobs } from '../db/schema.ts';
import { AppError, type AppErrorCode, type AppErrorStatus } from '../errors.ts';
import type { Logger } from '../logger.ts';
import type { FrameRole } from '../openrouter/catalog.ts';
import type { OpenRouterClient, VideoSubmissionImage, VideoSubmissionSettings } from '../openrouter/client.ts';
import type { KeyStore } from '../openrouter/key-store.ts';
import type { UploadRole, UploadService } from '../uploads/service.ts';
import { activeVideoJob } from './active-jobs.ts';
import type { InputMode } from './capabilities.ts';
import { type VideoRequestInput, videoRequestFingerprint } from './fingerprint.ts';
import { completeFixtureJobs } from './fixture-completer.ts';

/** The settings the caller resolved, for the images it resolved too. */
export interface VideoJobSettings {
  /** 'text' for a job without images. */
  mode: InputMode;
  /** [] for text. */
  frameImages: readonly FrameRole[];
  /** 0 for text. */
  referenceImages: number;
  duration: number;
  resolution: string;
  aspectRatio?: string;
  generateAudio: boolean;
}

/** One upload of a job, as `settings` stores it. */
export interface VideoJobUpload {
  reference: string;
  /** The upload's recorded role. */
  role: UploadRole;
}

/** What the `settings` column holds. */
export interface StoredVideoJobSettings extends VideoJobSettings {
  /** In the order given. Absent for a job without images. */
  uploads?: readonly VideoJobUpload[];
}

export type VideoJobUploads = Pick<UploadService, 'claim' | 'readClaimed' | 'releaseClaimConsumed'>;

export interface VideoJobReservation {
  userId: string;
  requestId: string;
  /** The fingerprint is computed from it; `prompt` is stored from it; its `images` are the uploads the job holds. */
  input: VideoRequestInput;
  /** Resolved by the caller. */
  model: string;
  settings: VideoJobSettings;
}

export type VideoJobReservationResult =
  /** A new row, status 'reserved'. */
  | { outcome: 'reserved'; job: VideoJob }
  /** The user's job with this request ID and fingerprint, in any state, unchanged. */
  | { outcome: 'existing'; job: VideoJob };

export type VideoJobStartResult =
  /** This call reserved it; the row as it stands after the image reads, the key read and the submission. */
  | { outcome: 'created'; job: VideoJob }
  /** As reserve's 'existing': unchanged, nothing read or sent. */
  | { outcome: 'existing'; job: VideoJob };

/** A move out of 'reserved'. `settle` adds the instant. */
type VideoJobSettlement =
  | { status: 'submitted'; providerJobId: string }
  | { status: 'rejected'; rejection: string }
  | { status: 'submit_unknown' };

export interface VideoJobHookContext {
  userId: string;
  requestId: string;
}

/** Test-only. Production wiring never passes them; no setting enables them. Each runs inside the transaction. */
export interface VideoJobTestHooks {
  afterUserLock?: (context: VideoJobHookContext) => Promise<void>;
  afterCount?: (context: VideoJobHookContext) => Promise<void>;
}

export interface VideoJobService {
  /** Step 1: the user's job with this request ID and the same fingerprint, or null when the user has none. */
  lookup(userId: string, requestId: string, input: VideoRequestInput): Promise<VideoJob | null>;
  /** Step 4. No production code calls it alone: a job reserved and never started holds its slot. */
  reserve(reservation: VideoJobReservation): Promise<VideoJobReservationResult>;
  /** Steps 4 to 8, in that order. The tool calls lookup (step 1), resolves (steps 2, 3), then start. */
  start(reservation: VideoJobReservation): Promise<VideoJobStartResult>;
}

function refuse(code: AppErrorCode, message: string, status: AppErrorStatus): AppError {
  return new AppError(code, message, { status, expose: true });
}

/**
 * Video jobs, reserved against the limits before anything reaches a provider. It validates no input: the caller
 * does. Every statement but the total count filters on the user, so another user's request ID is never seen.
 */
export function createVideoJobService(
  db: Database,
  options: {
    config: Pick<Config, 'mediaProvider' | 'generationLimitPerUser' | 'generationLimitTotal'>;
    openRouter: Pick<OpenRouterClient, 'submitVideo'>;
    keyStore: Pick<KeyStore, 'readForJob'>;
    /** Required, so no wiring can end a job and leave its uploads claimed. */
    uploads: VideoJobUploads;
    /** Without one nothing is logged. It never gets the key, the prompt, an image or an error's text. */
    logger?: Logger;
    now?: () => Date;
    hooks?: VideoJobTestHooks;
  },
): VideoJobService {
  const { config, openRouter, keyStore, uploads, logger, hooks } = options;
  const now = options.now ?? (() => new Date());

  async function find(
    database: Pick<Database, 'select'>,
    userId: string,
    requestId: string,
    input: VideoRequestInput,
  ): Promise<VideoJob | null> {
    const [job] = await database
      .select()
      .from(videoJobs)
      .where(and(eq(videoJobs.userId, userId), eq(videoJobs.requestId, requestId)));
    if (!job) return null;
    if (job.fingerprint !== videoRequestFingerprint(input)) {
      throw refuse('conflict', 'Request ID already has different inputs.', 409);
    }
    return job;
  }

  // Every move out of 'reserved' in this service goes through here. One transaction for the state write and the
  // uploads' release, so no job is in another state with an upload claimed and not consumed. The guard on 'reserved'
  // makes it lose to any move that committed first: under read committed, a write that waited on one re-checks its
  // `where` on the new row and updates nothing.
  // https://www.postgresql.org/docs/18/transaction-iso.html#XACT-READ-COMMITTED
  async function settle(
    { id, userId }: Pick<VideoJob, 'id' | 'userId'>,
    change: VideoJobSettlement,
    at: Date,
  ): Promise<VideoJob> {
    const instant =
      change.status === 'submitted' ? { submittedAt: at } : change.status === 'rejected' ? { finishedAt: at } : {};
    return db.transaction(
      async (tx) => {
        const [moved] = await tx
          .update(videoJobs)
          .set({ ...change, ...instant })
          .where(and(eq(videoJobs.id, id), eq(videoJobs.status, 'reserved')))
          .returning();
        if (moved) {
          // The job's ID is the claim ID of its uploads.
          await uploads.releaseClaimConsumed(userId, id, at, tx);
          return moved;
        }
        // Something else moved it first, and released its uploads with that move: report the row as it stands, and
        // write nothing more.
        const [current] = await tx.select().from(videoJobs).where(eq(videoJobs.id, id));
        if (!current) throw new AppError('internal', 'Video job vanished after its reservation');
        return current;
      },
      { isolationLevel: 'read committed' },
    );
  }

  // Step 5: what storage holds for each upload, in the order given, or null at the first that cannot be read.
  // Nothing was sent at that point, so any failure may end the job: it cannot hide a charge.
  async function readImages(job: VideoJob, references: readonly string[]): Promise<VideoSubmissionImage[] | null> {
    const images: VideoSubmissionImage[] = [];
    try {
      for (const reference of references) {
        const { role, contentType, byteLength, bytes } = await uploads.readClaimed(job.userId, reference, job.id);
        images.push({ role, contentType, byteLength, bytes });
      }
    } catch {
      return null;
    }
    return images;
  }

  const service: VideoJobService = {
    async lookup(userId, requestId, input) {
      if (config.mediaProvider !== 'fake') return find(db, userId, requestId, input);
      // The reservation's lock, so a read and a reservation never run the completer at once. A read therefore
      // waits behind a reservation in progress, and returns the job as the completer left it.
      return db.transaction(
        async (tx) => {
          await tx.execute(sql`select pg_advisory_xact_lock(71381656, 2)`);
          await completeFixtureJobs(tx, now(), uploads);
          return find(tx, userId, requestId, input);
        },
        { isolationLevel: 'read committed' },
      );
    },

    async reserve({ userId, requestId, input, model, settings }) {
      const context: VideoJobHookContext = { userId, requestId };
      // Read committed, so each statement after the locks sees what the previous holder committed.
      // https://www.postgresql.org/docs/18/transaction-iso.html#XACT-READ-COMMITTED
      return db.transaction(
        async (tx): Promise<VideoJobReservationResult> => {
          // The same row a key change locks, so a key change and a new job cannot pass each other.
          const [user] = await tx
            .select({ id: users.id })
            .from(users)
            .where(and(eq(users.id, userId), eq(users.status, 'active')))
            .for('update');
          if (!user) throw refuse('unauthorized', 'Unknown or revoked user', 401);
          await hooks?.afterUserLock?.(context);

          // Serialize the counts and the insert across users and replicas. Released at commit or rollback.
          // This service's key; uploads use (71381656, 1).
          // https://www.postgresql.org/docs/18/explicit-locking.html#ADVISORY-LOCKS
          await tx.execute(sql`select pg_advisory_xact_lock(71381656, 2)`);
          const at = now();
          // Under the lock and at the same instant, so the look-up and the counts see what the completer left.
          if (config.mediaProvider === 'fake') await completeFixtureJobs(tx, at, uploads);

          // Before the key and the counts, so an identical retry is never refused as at capacity.
          const existing = await find(tx, userId, requestId, input);
          if (existing) return { outcome: 'existing', job: existing };

          const [key] = await tx
            .select({ revision: openrouterKeys.revision, ciphertext: openrouterKeys.ciphertext })
            .from(openrouterKeys)
            .where(eq(openrouterKeys.userId, userId));
          if (!key || key.ciphertext === null) {
            throw refuse('invalid_request', 'Set your OpenRouter key first. Nothing was reserved.', 400);
          }

          const [mine] = await tx
            .select({ count: count() })
            .from(videoJobs)
            .where(and(eq(videoJobs.userId, userId), activeVideoJob(at)));
          if ((mine?.count ?? 0) >= config.generationLimitPerUser) {
            throw refuse(
              'not_ready',
              `At capacity: your limit of active video jobs (${config.generationLimitPerUser}) is reached. Nothing was reserved.`,
              429,
            );
          }
          const [all] = await tx.select({ count: count() }).from(videoJobs).where(activeVideoJob(at));
          if ((all?.count ?? 0) >= config.generationLimitTotal) {
            throw refuse(
              'not_ready',
              `At capacity: the service's limit of active video jobs (${config.generationLimitTotal}) is reached. Nothing was reserved.`,
              429,
            );
          }
          await hooks?.afterCount?.(context);

          // Last, so every other refusal and an existing job claim nothing. A refused claim rolls back the earlier
          // ones. The advisory lock comes first, so two reservations never hold claims at once.
          const id = randomUUID();
          const held: VideoJobUpload[] = [];
          for (const reference of input.images ?? []) {
            const { role } = await uploads.claim(userId, reference, id, tx);
            held.push({ reference, role });
          }
          const stored: StoredVideoJobSettings = held.length > 0 ? { ...settings, uploads: held } : settings;

          const [job] = await tx
            .insert(videoJobs)
            .values({
              id,
              userId,
              requestId,
              fingerprint: videoRequestFingerprint(input),
              provider: config.mediaProvider,
              status: 'reserved',
              keyRevision: key.revision,
              prompt: input.prompt,
              model,
              settings: stored,
              providerJobId: null,
              rejection: null,
              createdAt: at,
              submittedAt: null,
              finishedAt: null,
            })
            .returning();
          if (!job) throw new AppError('internal', 'Video job insert returned no row');
          return { outcome: 'reserved', job };
        },
        { isolationLevel: 'read committed' },
      );
    },

    // One entry point, so a submission cannot run without its committed reservation, or twice. A throw from the key
    // read, the provider call or the settling transaction leaves the job reserved, its uploads still claimed, and is
    // rethrown as is: a retry under the same request ID then finds it existing and sends nothing.
    async start(reservation) {
      const reserved = await service.reserve(reservation);
      if (reserved.outcome === 'existing') return reserved;
      const { job } = reserved;

      // Step 5. The settling write is outside the catch in readImages, so a throw from it leaves the job reserved.
      const images = await readImages(job, reservation.input.images ?? []);
      if (images === null) {
        return {
          outcome: 'created',
          job: await settle(job, { status: 'rejected', rejection: 'input_unavailable' }, now()),
        };
      }

      // Step 6: the key the job was accepted under, or null once it was replaced or cleared.
      const apiKey = await keyStore.readForJob(job.userId, job.keyRevision);
      if (apiKey === null) {
        return { outcome: 'created', job: await settle(job, { status: 'rejected', rejection: 'key_changed' }, now()) };
      }

      // Step 7: exactly one submission, never retried, whatever it answers.
      const { duration, resolution, aspectRatio, generateAudio } = reservation.settings;
      const settings: VideoSubmissionSettings = { duration, resolution, generateAudio };
      if (aspectRatio !== undefined) settings.aspectRatio = aspectRatio;
      const submitted = await openRouter.submitVideo({
        apiKey,
        model: job.model,
        prompt: job.prompt,
        settings,
        images,
      });
      const at = now();
      let change: VideoJobSettlement;
      switch (submitted.outcome) {
        case 'accepted':
          change = { status: 'submitted', providerJobId: submitted.providerJobId };
          break;
        case 'refused':
          change = { status: 'rejected', rejection: String(submitted.status) };
          break;
        case 'unknown':
          // Before the write, so it is there also when the write fails. The row does not hold the cause.
          logger?.warn({ jobId: job.id, cause: submitted.cause }, 'video submission outcome unknown');
          change = { status: 'submit_unknown' };
          break;
      }
      // Step 8 is part of step 7's write: the images went in the request, so the provider does not need them later.
      try {
        return { outcome: 'created', job: await settle(job, change, at) };
      } catch (error) {
        // The row keeps no trace of a paid job here, so the log is the only place its provider ID is left.
        if (submitted.outcome === 'accepted') {
          logger?.error(
            { jobId: job.id, providerJobId: submitted.providerJobId },
            'provider accepted the video job but its state could not be written',
          );
        }
        throw error;
      }
    },
  };
  return service;
}
