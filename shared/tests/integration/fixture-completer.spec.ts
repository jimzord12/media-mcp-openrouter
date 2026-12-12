import { and, count, eq, inArray, not } from 'drizzle-orm';
import pg from 'pg';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { type Config, loadConfig } from '../../src/config.ts';
import { runMigrations } from '../../src/db/client.ts';
import { type NewVideoJob, type VideoJob, videoJobs } from '../../src/db/schema.ts';
import { createFakeOpenRouterClient, type FakeOpenRouterClient } from '../../src/openrouter/fake.ts';
import type { KeyStore } from '../../src/openrouter/key-store.ts';
import type { UploadMetadata, UploadService } from '../../src/uploads/service.ts';
import { activeVideoJob } from '../../src/videos/active-jobs.ts';
import { type VideoRequestInput, videoRequestFingerprint } from '../../src/videos/fingerprint.ts';
import { createVideoJobService, type VideoJobService } from '../../src/videos/video-jobs.ts';
import { required } from '../support/config.ts';
import {
  createUserWithKey,
  expectRefusal,
  seedClaimedUpload,
  seedVideoJob,
  textReservation,
  videoJobRefusals,
  videoKeyStore,
  videoUploads,
  waitForLockWaiters,
} from '../support/video-jobs.ts';
import { createTestDatabase } from './helpers.ts';

// The injected clock: T, far from the database's own, plus an offset each case moves.
const T = new Date('2026-03-01T12:00:00.000Z');
const atOffset = (seconds: number) => new Date(T.getTime() + Math.round(seconds * 1000));
const input: VideoRequestInput = { prompt: 'A red fox at dawn' };

type ServiceConfig = Pick<Config, 'mediaProvider' | 'generationLimitPerUser' | 'generationLimitTotal'>;

interface UploadState {
  claim_id: string | null;
  consumed_at: Date | null;
  cleanup_after: Date | null;
}

describe('the fixture completer, through the video job service', () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let offsetSeconds = 0;
  const now = () => atOffset(offsetSeconds);
  let fake: FakeOpenRouterClient;
  let uploads: UploadService;
  let service: VideoJobService;

  function setClock(seconds: number): void {
    offsetSeconds = seconds;
  }

  function serviceWith(
    options: {
      config?: ServiceConfig;
      uploads?: Pick<UploadService, 'releaseClaimConsumed'>;
      keyStore?: Pick<KeyStore, 'readForJob'>;
    } = {},
  ): VideoJobService {
    return createVideoJobService(database.handle.db, {
      config: options.config ?? loadConfig(required),
      now,
      openRouter: fake,
      keyStore: options.keyStore ?? videoKeyStore(database.handle.db),
      uploads: options.uploads ?? uploads,
    });
  }

  beforeAll(async () => {
    database = await createTestDatabase();
    await runMigrations(database.handle.db);
  });
  afterAll(() => database?.drop());
  // The completer moves every user's jobs, so each case starts with none.
  beforeEach(async () => {
    await database.handle.db.delete(videoJobs);
    setClock(0);
    fake = createFakeOpenRouterClient();
    uploads = videoUploads(database.handle.db, { now });
    service = serviceWith();
  });

  /** A job for `userId` under `requestId`, carrying the fingerprint and prompt of `input`. */
  function seedReadable(userId: string, requestId: string, values: Partial<NewVideoJob> = {}): Promise<VideoJob> {
    return seedVideoJob(database.handle.db, {
      fingerprint: videoRequestFingerprint(input),
      prompt: input.prompt,
      ...values,
      userId,
      requestId,
    });
  }

  async function rowOf(id: string): Promise<VideoJob | undefined> {
    const [row] = await database.handle.db.select().from(videoJobs).where(eq(videoJobs.id, id));
    return row;
  }

  async function uploadState(upload: UploadMetadata): Promise<UploadState | undefined> {
    const result = await database.handle.pool.query<UploadState>(
      'select claim_id, consumed_at, cleanup_after from uploads where id = $1',
      [upload.reference.replace(/^mmup_/, '')],
    );
    return result.rows[0];
  }

  const stillClaimed = (claimId: string): UploadState => ({
    claim_id: claimId,
    consumed_at: null,
    cleanup_after: null,
  });
  const releasedAt = (claimId: string, at: Date): UploadState => ({
    claim_id: claimId,
    consumed_at: at,
    cleanup_after: at,
  });

  describe('completion of a submitted fake job', () => {
    it('keeps it active until 5 s after its submission, then completes it in the reservation and on a read', async () => {
      const { userId } = await createUserWithKey(database.handle.db);
      const first = textReservation(userId, 'first');
      const started = await service.start(first);
      expect(started).toMatchObject({ outcome: 'created', job: { status: 'submitted', submittedAt: T } });

      setClock(4.9);
      expect(await service.lookup(userId, 'first', first.input)).toEqual(started.job);
      await expectRefusal(service.start(textReservation(userId, 'second')), videoJobRefusals.perUserLimit(1));

      setClock(5);
      await expect(service.start(textReservation(userId, 'second'))).resolves.toMatchObject({ outcome: 'created' });
      const completed = { ...started.job, status: 'completed', finishedAt: atOffset(5) };
      expect(await service.lookup(userId, 'first', first.input)).toEqual(completed);
      expect(await rowOf(started.job.id)).toEqual(completed);
    });

    it('completes it on a read alone, 5 s after its submission', async () => {
      const { userId } = await createUserWithKey(database.handle.db);
      const first = textReservation(userId, 'read-alone');
      const started = await service.start(first);

      setClock(5);
      const completed = { ...started.job, status: 'completed', finishedAt: atOffset(5) };
      expect(await service.lookup(userId, 'read-alone', first.input)).toEqual(completed);
      expect(await rowOf(started.job.id)).toEqual(completed);
    });

    it('returns it completed as existing to an identical start 5 s after its submission, sending nothing', async () => {
      const { userId } = await createUserWithKey(database.handle.db);
      const first = textReservation(userId, 'identical');
      const started = await service.start(first);
      expect(fake.submissions).toHaveLength(1);

      setClock(5);
      await expect(service.start(first)).resolves.toEqual({
        outcome: 'existing',
        job: { ...started.job, status: 'completed', finishedAt: atOffset(5) },
      });
      expect(fake.submissions).toHaveLength(1);
    });
  });

  describe('interruption of a reserved fake job', () => {
    it('keeps it reserved for 60 s, then rejects it as interrupted and releases its uploads at the same instant', async () => {
      const { userId } = await createUserWithKey(database.handle.db);
      const job = await seedReadable(userId, 'stuck', { createdAt: T });
      const upload = await seedClaimedUpload(database.handle.db, uploads, { userId, claimId: job.id });
      const other = await createUserWithKey(database.handle.db);
      const activeJob = await seedVideoJob(database.handle.db, { userId: other.userId, createdAt: atOffset(30) });
      const activeUpload = await seedClaimedUpload(database.handle.db, uploads, {
        userId: other.userId,
        claimId: activeJob.id,
      });

      setClock(60);
      expect(await service.lookup(userId, 'stuck', input)).toEqual(job);
      expect(await uploadState(upload)).toEqual(stillClaimed(job.id));

      setClock(60.1);
      const interrupted = { ...job, status: 'rejected', rejection: 'interrupted', finishedAt: atOffset(60.1) };
      expect(await service.lookup(userId, 'stuck', input)).toEqual(interrupted);
      expect(await rowOf(job.id)).toEqual(interrupted);
      expect(await uploadState(upload)).toEqual(releasedAt(job.id, atOffset(60.1)));

      expect(await rowOf(activeJob.id)).toEqual(activeJob);
      expect(await uploadState(activeUpload)).toEqual(stillClaimed(activeJob.id));
    });
  });

  it("moves every user's stale fake jobs, and releases their uploads under their own user, in another user's start", async () => {
    const a = await createUserWithKey(database.handle.db);
    const reserved = await seedVideoJob(database.handle.db, { userId: a.userId, createdAt: atOffset(-60.1) });
    const upload = await seedClaimedUpload(database.handle.db, uploads, { userId: a.userId, claimId: reserved.id });
    const submitted = await seedVideoJob(database.handle.db, {
      userId: a.userId,
      status: 'submitted',
      createdAt: atOffset(-6),
      submittedAt: atOffset(-5),
    });
    const b = await createUserWithKey(database.handle.db);

    await expect(service.start(textReservation(b.userId, 'other-user'))).resolves.toMatchObject({ outcome: 'created' });

    expect(await rowOf(reserved.id)).toEqual({
      ...reserved,
      status: 'rejected',
      rejection: 'interrupted',
      finishedAt: T,
    });
    expect(await rowOf(submitted.id)).toEqual({ ...submitted, status: 'completed', finishedAt: T });
    expect(await uploadState(upload)).toEqual(releasedAt(reserved.id, T));
  });

  it("rolls back every move when an upload release fails, and rejects with the release's own error", async () => {
    const { userId } = await createUserWithKey(database.handle.db);
    const job = await seedReadable(userId, 'release-fails', { createdAt: T });
    const submitted = await seedVideoJob(database.handle.db, { userId, status: 'submitted', createdAt: T });
    const failure = new Error('the upload release failed');
    const failing = serviceWith({ uploads: { releaseClaimConsumed: () => Promise.reject(failure) } });

    setClock(60.1);
    await expect(failing.lookup(userId, 'release-fails', input)).rejects.toBe(failure);

    expect(await rowOf(job.id)).toEqual(job);
    expect(await rowOf(submitted.id)).toEqual(submitted);
  });

  it('never moves an OpenRouter job, whatever its age', async () => {
    const a = await createUserWithKey(database.handle.db);
    const submitted = await seedVideoJob(database.handle.db, {
      userId: a.userId,
      provider: 'openrouter',
      status: 'submitted',
      createdAt: atOffset(-3600),
      submittedAt: atOffset(-3600),
    });
    const reserved = await seedReadable(a.userId, 'real-reserved', {
      provider: 'openrouter',
      createdAt: atOffset(-3600),
    });
    const b = await createUserWithKey(database.handle.db);

    expect(await service.lookup(a.userId, 'real-reserved', input)).toEqual(reserved);
    await expect(service.start(textReservation(b.userId, 'beside-real'))).resolves.toMatchObject({
      outcome: 'created',
    });

    expect(await rowOf(submitted.id)).toEqual(submitted);
    expect(await rowOf(reserved.id)).toEqual(reserved);
  });

  it('moves nothing while the provider is openrouter: lookup and reserve are refused at the gate', async () => {
    const { userId } = await createUserWithKey(database.handle.db);
    const stale = await seedReadable(userId, 'gated', { createdAt: atOffset(-120) });
    const gated = serviceWith({ config: { ...loadConfig(required), mediaProvider: 'openrouter' } });

    await expectRefusal(gated.lookup(userId, 'gated', input), videoJobRefusals.providerGate);
    await expectRefusal(gated.reserve(textReservation(userId, 'gated-new')), videoJobRefusals.providerGate);

    expect(await rowOf(stale.id)).toEqual(stale);
  });

  it('moves exactly the fake jobs the active-job condition calls inactive at the same instant', async () => {
    const { userId } = await createUserWithKey(database.handle.db);
    const seed = (values: Partial<NewVideoJob>) => seedVideoJob(database.handle.db, { userId, ...values });
    const reserved60 = await seed({ createdAt: atOffset(-60) });
    const reserved601 = await seed({ createdAt: atOffset(-60.1) });
    const submitted49 = await seed({ status: 'submitted', createdAt: atOffset(-10), submittedAt: atOffset(-4.9) });
    const submitted50 = await seed({ status: 'submitted', createdAt: atOffset(-10), submittedAt: atOffset(-5) });

    expect(await service.lookup(userId, 'no-such-request', input)).toBeNull();

    const [stillMatched] = await database.handle.db
      .select({ count: count() })
      .from(videoJobs)
      .where(
        and(
          eq(videoJobs.provider, 'fake'),
          inArray(videoJobs.status, ['reserved', 'submitted']),
          not(activeVideoJob(T)),
        ),
      );
    expect(stillMatched?.count).toBe(0);
    expect(await rowOf(reserved60.id)).toEqual(reserved60);
    expect(await rowOf(reserved601.id)).toEqual({
      ...reserved601,
      status: 'rejected',
      rejection: 'interrupted',
      finishedAt: T,
    });
    expect(await rowOf(submitted49.id)).toEqual(submitted49);
    expect(await rowOf(submitted50.id)).toEqual({ ...submitted50, status: 'completed', finishedAt: T });
  });

  describe('a read beside other writers', () => {
    it('waits for the reservation lock before it reads', async () => {
      const { userId } = await createUserWithKey(database.handle.db);
      const job = await seedReadable(userId, 'behind-lock', { createdAt: T });
      const holder = new pg.Client({ connectionString: database.url });
      await holder.connect();
      try {
        await holder.query('begin');
        await holder.query('select pg_advisory_xact_lock(71381656, 2)');
        let settled = false;
        const read = service.lookup(userId, 'behind-lock', input).finally(() => {
          settled = true;
        });
        // Handled below; a failure meanwhile must not be reported as unhandled.
        read.catch(() => {});

        await waitForLockWaiters(database.url, 1);
        expect(settled).toBe(false);
        await holder.query('rollback');
        await expect(read).resolves.toEqual(job);
      } finally {
        await holder.query('rollback').catch(() => {});
        await holder.end();
      }
    });

    it('leaves a job another session moved to submitted first, and its uploads claimed', async () => {
      const { userId } = await createUserWithKey(database.handle.db);
      const job = await seedReadable(userId, 'moved-first', { createdAt: T });
      const upload = await seedClaimedUpload(database.handle.db, uploads, { userId, claimId: job.id });
      const mover = new pg.Client({ connectionString: database.url });
      await mover.connect();
      try {
        await mover.query('begin');
        await mover.query(
          `update video_jobs set status = 'submitted', provider_job_id = 'moved-first-provider-job', submitted_at = $1
           where id = $2 and status = 'reserved'`,
          [atOffset(60.1), job.id],
        );

        setClock(60.1);
        const read = service.lookup(userId, 'moved-first', input);
        read.catch(() => {});
        await waitForLockWaiters(database.url, 1);
        await mover.query('commit');

        const submitted = {
          ...job,
          status: 'submitted',
          providerJobId: 'moved-first-provider-job',
          submittedAt: atOffset(60.1),
        };
        await expect(read).resolves.toEqual(submitted);
        expect(await rowOf(job.id)).toEqual(submitted);
        expect(await uploadState(upload)).toEqual(stillClaimed(job.id));
      } finally {
        await mover.query('rollback').catch(() => {});
        await mover.end();
      }
    });

    it('gives a start whose job a read interrupted first that job as the read left it, with no second write', async () => {
      const { userId } = await createUserWithKey(database.handle.db);
      const reservation = textReservation(userId, 'interrupted-first');
      const keys = videoKeyStore(database.handle.db);
      let reader: VideoJobService | undefined;
      let readResult: VideoJob | null = null;
      const racing = serviceWith({
        keyStore: {
          // Between the reservation's commit and the submission's write, a read 60.1 s later interrupts the job.
          readForJob: async (user, revision) => {
            setClock(60.1);
            readResult = (await reader?.lookup(userId, 'interrupted-first', reservation.input)) ?? null;
            return keys.readForJob(user, revision);
          },
        },
      });
      reader = racing;

      const result = await racing.start(reservation);

      expect(readResult).toMatchObject({ status: 'rejected', rejection: 'interrupted', finishedAt: atOffset(60.1) });
      expect(result).toEqual({ outcome: 'created', job: readResult });
      expect(await rowOf(result.job.id)).toEqual(readResult);
    });
  });
});
