import { randomUUID } from 'node:crypto';
import { and, count, eq, sql } from 'drizzle-orm';
import type { Config } from '../config.ts';
import type { Database } from '../db/client.ts';
import { openrouterKeys, users, type VideoJob, videoJobs } from '../db/schema.ts';
import { AppError, type AppErrorCode, type AppErrorStatus } from '../errors.ts';
import type { FrameRole } from '../openrouter/catalog.ts';
import { activeVideoJob } from './active-jobs.ts';
import type { InputMode } from './capabilities.ts';
import { type VideoRequestInput, videoRequestFingerprint } from './fingerprint.ts';

/** The resolved settings, stored as `settings`. Milestone 3 adds the uploads. */
export interface VideoJobSettings {
  /** 'text' in this Milestone. */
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

export interface VideoJobReservation {
  userId: string;
  requestId: string;
  /** The fingerprint is computed from it; `prompt` is stored from it. */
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
  /** Step 4. */
  reserve(reservation: VideoJobReservation): Promise<VideoJobReservationResult>;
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
    now?: () => Date;
    hooks?: VideoJobTestHooks;
  },
): VideoJobService {
  const { config, hooks } = options;
  const now = options.now ?? (() => new Date());

  // The real submission sends nothing yet, so nothing is reserved for it.
  function requireProvider(): void {
    if (config.mediaProvider === 'openrouter') {
      throw refuse(
        'not_ready',
        'Video generation through OpenRouter is not available yet. Nothing was reserved or submitted.',
        503,
      );
    }
  }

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

  return {
    async lookup(userId, requestId, input) {
      requireProvider();
      return find(db, userId, requestId, input);
    },

    async reserve({ userId, requestId, input, model, settings }) {
      requireProvider();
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

          const [job] = await tx
            .insert(videoJobs)
            .values({
              id: randomUUID(),
              userId,
              requestId,
              fingerprint: videoRequestFingerprint(input),
              provider: config.mediaProvider,
              status: 'reserved',
              keyRevision: key.revision,
              prompt: input.prompt,
              model,
              settings,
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
  };
}
