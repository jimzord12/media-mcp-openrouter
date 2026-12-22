import { and, eq, sql } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { type Config, loadConfig } from '../../src/config.ts';
import { runMigrations } from '../../src/db/client.ts';
import { type VideoJob, videoJobs } from '../../src/db/schema.ts';
import type { OpenRouterClient } from '../../src/openrouter/client.ts';
import { createFakeOpenRouterClient, type FakeSubmitAnswer } from '../../src/openrouter/fake.ts';
import type { KeyStore } from '../../src/openrouter/key-store.ts';
import type { UploadObjectStore } from '../../src/uploads/objects.ts';
import type { UploadMetadata, UploadService } from '../../src/uploads/service.ts';
import {
  createVideoJobService,
  type VideoJobService,
  type VideoJobTestHooks,
  type VideoJobUploads,
} from '../../src/videos/video-jobs.ts';
import { required } from '../support/config.ts';
import { s3Double } from '../support/smoke.ts';
import {
  claimedBy,
  consumedBy,
  createUserWithKey,
  expectRefusal,
  faultBeforeRelease,
  imageReservation,
  rejectionOf,
  seedUpload,
  syntheticUploadImage,
  textReservation,
  textVideoSettings,
  uploadHolds,
  videoJobRefusals,
  videoJobRows,
  videoKeyStore,
  videoUploads,
} from '../support/video-jobs.ts';
import { createTestDatabase } from './helpers.ts';

// Every submission goes to the fake or to a stub, and every byte to the S3 double: nothing reaches the network. The
// key and the images are synthetic.

// The injected clock, far from the database's own. `later` is when a submission that moves the clock answers.
const clock = new Date('2026-03-01T12:00:00.000Z');
const later = new Date('2026-03-01T12:00:02.000Z');

type ServiceConfig = Pick<Config, 'mediaProvider' | 'generationLimitPerUser' | 'generationLimitTotal'>;

const references = (images: readonly UploadMetadata[]) => images.map((image) => image.reference);

describe("a video job's uploads", () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let at: Date;
  const now = () => at;
  let objects: UploadObjectStore;
  let uploads: UploadService;

  beforeAll(async () => {
    database = await createTestDatabase();
    await runMigrations(database.handle.db);
  });
  afterAll(() => database?.drop());
  // The total limit counts every user's jobs, so each case starts with none.
  beforeEach(async () => {
    await database.handle.db.delete(videoJobs);
    at = clock;
    objects = s3Double();
    uploads = videoUploads(database.handle.db, { now, objects });
  });

  function serviceWith(
    openRouter: Pick<OpenRouterClient, 'submitVideo'>,
    options: {
      config?: ServiceConfig;
      keyStore?: Pick<KeyStore, 'readForJob'>;
      uploads?: VideoJobUploads;
      now?: () => Date;
      hooks?: VideoJobTestHooks;
    } = {},
  ): VideoJobService {
    return createVideoJobService(database.handle.db, {
      config: options.config ?? loadConfig(required),
      now: options.now ?? now,
      openRouter,
      keyStore: options.keyStore ?? videoKeyStore(database.handle.db),
      uploads: options.uploads ?? uploads,
      ...(options.hooks === undefined ? {} : { hooks: options.hooks }),
    });
  }

  const seed = (userId: string, options?: Parameters<typeof seedUpload>[3]) =>
    seedUpload(database.handle.db, uploads, userId, options);

  const holdsOf = (images: readonly UploadMetadata[]) => uploadHolds(database.handle.db, references(images));

  async function onlyRowOf(userId: string): Promise<VideoJob> {
    const [row, ...others] = await videoJobRows(database.handle.db, userId);
    expect(others).toEqual([]);
    if (!row) throw new Error('The user has no video job');
    return row;
  }

  describe('claimed by the reservation', () => {
    it("claims each upload for the job's ID and stores its reference and role, and no uploads key without images", async () => {
      const { userId } = await createUserWithKey(database.handle.db);
      const images = [await seed(userId, { role: 'last_frame' }), await seed(userId, { role: 'first_frame' })];
      const reservation = imageReservation(userId, 'two-images', images);
      const service = serviceWith(createFakeOpenRouterClient());

      const { outcome, job } = await service.reserve(reservation);

      expect(outcome).toBe('reserved');
      expect(await holdsOf(images)).toEqual([claimedBy(job.id), claimedBy(job.id)]);
      expect(job.settings).toStrictEqual({
        ...reservation.settings,
        uploads: [
          { reference: images[0]?.reference, role: 'last_frame' },
          { reference: images[1]?.reference, role: 'first_frame' },
        ],
      });
      expect(await onlyRowOf(userId)).toEqual(job);

      const other = await createUserWithKey(database.handle.db);
      const text = await service.reserve(textReservation(other.userId, 'text'));
      expect(text.job.settings).toStrictEqual(textVideoSettings);
      expect((await onlyRowOf(other.userId)).settings).toStrictEqual(textVideoSettings);
    });

    it("claims in the order given, after the counts and before the insert, on the reservation's transaction and lock", async () => {
      const { userId } = await createUserWithKey(database.handle.db);
      const images = [await seed(userId), await seed(userId)];
      const events: string[] = [];
      const watched: UploadService = {
        ...uploads,
        claim: async (user, reference, claimId, tx) => {
          const claimed = await uploads.claim(user, reference, claimId, tx);
          if (!tx) throw new Error('The claim was given no transaction');
          const locks = await tx.execute<{ key: number }>(
            sql`select objid::int as key from pg_locks
                where locktype = 'advisory' and pid = pg_backend_pid() and classid = 71381656`,
          );
          const inserted = await tx.select({ id: videoJobs.id }).from(videoJobs).where(eq(videoJobs.id, claimId));
          const keys = locks.rows.map((lock) => lock.key).join(' ');
          events.push(`claim ${reference}: locks ${keys}, rows ${inserted.length}`);
          return claimed;
        },
      };
      const hooks: VideoJobTestHooks = {
        afterCount: async () => {
          events.push('counted');
        },
      };

      await serviceWith(createFakeOpenRouterClient(), { uploads: watched, hooks }).reserve(
        imageReservation(userId, 'claims-last', images),
      );

      expect(events).toEqual(['counted', ...references(images).map((name) => `claim ${name}: locks 2, rows 0`)]);
    });

    it('takes a reference given twice as given, and does not compare the settings with the roles', async () => {
      const { userId } = await createUserWithKey(database.handle.db);
      const upload = await seed(userId, { role: 'first_frame' });
      const fake = createFakeOpenRouterClient();
      const twice = [upload.reference, upload.reference];

      // The settings of a text request, though the job names two images.
      const { job } = await serviceWith(fake).start(textReservation(userId, 'twice', { images: twice }));

      const stored = { reference: upload.reference, role: 'first_frame' };
      expect(job).toMatchObject({ status: 'submitted' });
      expect(job.settings).toStrictEqual({ ...textVideoSettings, uploads: [stored, stored] });
      expect(fake.submissions.map(({ images }) => images.map(({ role }) => role))).toEqual([
        ['first_frame', 'first_frame'],
      ]);
      expect(await holdsOf([upload])).toEqual([consumedBy(job.id, clock)]);
    });
  });

  describe('refused by the reservation', () => {
    const twoEach = loadConfig({ ...required, GENERATION_LIMIT_PER_USER: '2' });

    it.each<[string, (userId: string) => Promise<UploadMetadata>]>([
      [
        "another user's upload",
        async () => {
          const other = await createUserWithKey(database.handle.db);
          return seed(other.userId);
        },
      ],
      [
        'an upload another job claimed',
        async (userId) => {
          const upload = await seed(userId);
          await serviceWith(createFakeOpenRouterClient(), { config: twoEach }).reserve(
            imageReservation(userId, 'holder', [upload]),
          );
          return upload;
        },
      ],
      [
        'an expired upload',
        async (userId) => {
          at = new Date(clock.getTime() - 86_400_000);
          const upload = await seed(userId);
          at = clock;
          return upload;
        },
      ],
    ])('refuses %s after a free one, with no new job and the free one unclaimed', async (_name, unavailable) => {
      const { userId } = await createUserWithKey(database.handle.db);
      const images = [await seed(userId), await unavailable(userId)];
      const rowsBefore = await videoJobRows(database.handle.db, userId);
      const holdsBefore = await holdsOf(images);
      expect(holdsBefore[0]).toMatchObject({ claimId: null, consumedAt: null });

      await expectRefusal(
        serviceWith(createFakeOpenRouterClient(), { config: twoEach }).reserve(
          imageReservation(userId, 'refused', images),
        ),
        videoJobRefusals.uploadUnavailable,
      );

      expect(await videoJobRows(database.handle.db, userId)).toEqual(rowsBefore);
      expect(await holdsOf(images)).toEqual(holdsBefore);
    });

    it('claims nothing for a request refused at the per-user limit', async () => {
      const { userId } = await createUserWithKey(database.handle.db);
      const held = await seed(userId);
      const free = await seed(userId);
      const freeBefore = await holdsOf([free]);
      const service = serviceWith(createFakeOpenRouterClient());
      const { job } = await service.reserve(imageReservation(userId, 'holder', [held]));

      await expectRefusal(
        service.reserve(imageReservation(userId, 'over-limit', [free])),
        videoJobRefusals.perUserLimit(1),
      );

      expect(await onlyRowOf(userId)).toEqual(job);
      expect(await holdsOf([held])).toEqual([claimedBy(job.id)]);
      expect(await holdsOf([free])).toEqual(freeBefore);
    });
  });

  it('answers a retry of an accepted job as existing, and as a conflict with its images in the other order', async () => {
    const { userId } = await createUserWithKey(database.handle.db);
    const images = [await seed(userId), await seed(userId)];
    const fake = createFakeOpenRouterClient();
    const service = serviceWith(fake);

    const { job } = await service.start(imageReservation(userId, 'retried', images));
    expect(await holdsOf(images)).toEqual([consumedBy(job.id, clock), consumedBy(job.id, clock)]);

    expect(await service.start(imageReservation(userId, 'retried', images))).toEqual({ outcome: 'existing', job });
    await expectRefusal(
      service.start(imageReservation(userId, 'retried', images.toReversed())),
      videoJobRefusals.conflict,
    );
    expect(fake.submissions).toHaveLength(1);
    expect(await onlyRowOf(userId)).toEqual(job);
  });

  it('are read back one at a time after the reservation committed, and sent in the order given', async () => {
    const { userId } = await createUserWithKey(database.handle.db);
    const sources = [
      { role: 'reference' as const, image: await syntheticUploadImage('webp', { width: 5, background: '#803010' }) },
      { role: 'first_frame' as const, image: await syntheticUploadImage('png', { width: 7, background: '#103080' }) },
      { role: 'last_frame' as const, image: await syntheticUploadImage('jpeg', { width: 9, background: '#308010' }) },
    ];
    const reads: string[] = [];
    const committed: unknown[] = [];
    let reading = 0;
    let mostAtOnce = 0;
    const watched = videoUploads(database.handle.db, {
      now,
      objects: {
        ...objects,
        read: async (key, versionId, byteLength) => {
          reading += 1;
          mostAtOnce = Math.max(mostAtOnce, reading);
          reads.push(key.replace(/^uploads\//, 'mmup_'));
          // On a connection of its own, so it sees the job only once the reservation has committed.
          committed.push((await videoJobRows(database.handle.db, userId)).map((row) => row.status));
          const bytes = await objects.read(key, versionId, byteLength);
          reading -= 1;
          return bytes;
        },
      },
    });
    const images: UploadMetadata[] = [];
    for (const source of sources) images.push(await seed(userId, source));
    const fake = createFakeOpenRouterClient();

    await serviceWith(fake, { uploads: watched }).start(imageReservation(userId, 'three-images', images));

    expect(fake.submissions).toHaveLength(1);
    expect(fake.submissions[0]?.images).toEqual(
      sources.map(({ role, image }) => ({
        role,
        contentType: image.contentType,
        byteLength: image.bytes.length,
        bytes: image.bytes,
      })),
    );
    expect(reads).toEqual(references(images));
    expect(committed).toEqual([['reserved'], ['reserved'], ['reserved']]);
    expect(mostAtOnce).toBe(1);
  });

  describe('consumed with the job', () => {
    it.each<[string, FakeSubmitAnswer, Partial<VideoJob>]>([
      ['accepted', { answer: 'accept' }, { status: 'submitted', submittedAt: later, finishedAt: null }],
      [
        'refused with 402',
        { answer: 'refuse', status: 402 },
        { status: 'rejected', rejection: '402', submittedAt: null, finishedAt: later },
      ],
      ['timed out', { answer: 'timeout' }, { status: 'submit_unknown', submittedAt: null, finishedAt: null }],
    ])(
      'releases every upload when the submission is %s, at the clock read after it',
      async (_name, answer, expected) => {
        const { userId } = await createUserWithKey(database.handle.db);
        const images = [await seed(userId), await seed(userId)];
        const fake = createFakeOpenRouterClient({ submitVideo: answer });
        const slow: Pick<OpenRouterClient, 'submitVideo'> = {
          submitVideo: async (submission) => {
            const outcome = await fake.submitVideo(submission);
            at = later;
            return outcome;
          },
        };

        const { outcome, job } = await serviceWith(slow).start(imageReservation(userId, 'consumed', images));

        expect(outcome).toBe('created');
        expect(job).toMatchObject(expected);
        expect(await onlyRowOf(userId)).toEqual(job);
        expect(await holdsOf(images)).toEqual([consumedBy(job.id, later), consumedBy(job.id, later)]);
      },
    );

    it("releases at the instant of the job's own move, from one reading of the clock", async () => {
      const { userId } = await createUserWithKey(database.handle.db);
      const images = [await seed(userId)];
      let ticks = 0;
      const ticking = () => new Date(clock.getTime() + ticks++ * 1000);

      const { job } = await serviceWith(createFakeOpenRouterClient(), { now: ticking }).start(
        imageReservation(userId, 'one-instant', images),
      );

      if (!job.submittedAt) throw new Error('The job was not submitted');
      expect(await holdsOf(images)).toEqual([consumedBy(job.id, job.submittedAt)]);
    });

    it("runs the release for a job without images too, in the move's transaction", async () => {
      const { userId } = await createUserWithKey(database.handle.db);
      const fault = new Error('injected release fault');
      const faulted = faultBeforeRelease(uploads, fault);

      const service = serviceWith(createFakeOpenRouterClient(), { uploads: faulted.uploads });

      expect(await rejectionOf(service.start(textReservation(userId, 'text-release')))).toBe(fault);
      expect(faulted.seen).toEqual(['submitted']);
      expect(await onlyRowOf(userId)).toMatchObject({ status: 'reserved', submittedAt: null });
    });
  });

  describe('that cannot be read back', () => {
    /** The suite's uploads over the S3 double, whose `read` records each reference and rejects for `failing`. */
    function unreadable(failing: () => string | undefined): { uploads: UploadService; reads: string[] } {
      const reads: string[] = [];
      return {
        reads,
        uploads: videoUploads(database.handle.db, {
          now,
          objects: {
            ...objects,
            read: async (key, versionId, byteLength) => {
              const reference = key.replace(/^uploads\//, 'mmup_');
              reads.push(reference);
              if (reference === failing()) throw new Error('injected storage fault');
              return objects.read(key, versionId, byteLength);
            },
          },
        }),
      };
    }

    it.each<[string, (reference: string, failRead: (reference: string) => void) => Promise<void>]>([
      ['a storage read that rejects', async (reference, failRead) => failRead(reference)],
      [
        'bytes of another length than recorded',
        async (reference) => {
          await database.handle.pool.query('update uploads set byte_length = byte_length + 1 where id = $1', [
            reference.replace(/^mmup_/, ''),
          ]);
        },
      ],
    ])('reject the job as input_unavailable for %s, send nothing, and are all consumed', async (_name, spoil) => {
      const { userId } = await createUserWithKey(database.handle.db);
      const images = [await seed(userId), await seed(userId)];
      let failing: string | undefined;
      const store = unreadable(() => failing);
      await spoil(images[1]?.reference ?? '', (reference) => {
        failing = reference;
      });
      const fake = createFakeOpenRouterClient();
      const keys = videoKeyStore(database.handle.db);
      const readForJob = vi.fn((user: string, revision: string) => keys.readForJob(user, revision));
      const service = serviceWith(fake, { uploads: store.uploads, keyStore: { readForJob } });

      const { outcome, job } = await service.start(imageReservation(userId, 'unreadable', images));

      expect(outcome).toBe('created');
      expect(job).toMatchObject({
        status: 'rejected',
        rejection: 'input_unavailable',
        finishedAt: clock,
        submittedAt: null,
        providerJobId: null,
      });
      expect(await onlyRowOf(userId)).toEqual(job);
      expect(readForJob).not.toHaveBeenCalled();
      expect(fake.submissions).toEqual([]);
      expect(await holdsOf(images)).toEqual([consumedBy(job.id, clock), consumedBy(job.id, clock)]);

      // The per-user limit is 1, so this shows the slot is free.
      expect(await service.start(textReservation(userId, 'after'))).toMatchObject({ outcome: 'created' });
    });

    it('end the reading at the first that fails, and are still all consumed', async () => {
      const { userId } = await createUserWithKey(database.handle.db);
      const images = [await seed(userId), await seed(userId)];
      const store = unreadable(() => images[0]?.reference);

      const { job } = await serviceWith(createFakeOpenRouterClient(), { uploads: store.uploads }).start(
        imageReservation(userId, 'first-unreadable', images),
      );

      expect(job).toMatchObject({ status: 'rejected', rejection: 'input_unavailable' });
      expect(store.reads).toEqual([images[0]?.reference]);
      expect(await holdsOf(images)).toEqual([consumedBy(job.id, clock), consumedBy(job.id, clock)]);
    });
  });

  it.each<[string, (error: Error) => { answer?: FakeSubmitAnswer; keyStore?: Pick<KeyStore, 'readForJob'> }]>([
    ['the submission', (error) => ({ answer: { answer: 'throw', error } })],
    ['the key read', (error) => ({ keyStore: { readForJob: () => Promise.reject(error) } })],
  ])('stay claimed by a job left reserved when %s throws', async (_name, faultWith) => {
    const { userId } = await createUserWithKey(database.handle.db);
    const images = [await seed(userId), await seed(userId)];
    const injected = new Error('injected fault');
    const { answer, keyStore } = faultWith(injected);
    const fake = createFakeOpenRouterClient(answer === undefined ? {} : { submitVideo: answer });
    const service = serviceWith(fake, keyStore === undefined ? {} : { keyStore });

    expect(await rejectionOf(service.start(imageReservation(userId, 'thrown', images)))).toBe(injected);

    const row = await onlyRowOf(userId);
    expect(row).toMatchObject({ status: 'reserved', submittedAt: null, finishedAt: null });
    expect(await holdsOf(images)).toEqual([claimedBy(row.id), claimedBy(row.id)]);
  });

  it('keep the instant of another move that ended the job first, and are not released again', async () => {
    const { userId } = await createUserWithKey(database.handle.db);
    const images = [await seed(userId)];
    const releaseClaimConsumed = vi.fn<UploadService['releaseClaimConsumed']>((user, claimId, instant, tx) =>
      uploads.releaseClaimConsumed(user, claimId, instant, tx),
    );
    const stub: Pick<OpenRouterClient, 'submitVideo'> = {
      submitVideo: async () => {
        await database.handle.db.transaction(async (tx) => {
          const [moved] = await tx
            .update(videoJobs)
            .set({ status: 'rejected', rejection: 'interrupted', finishedAt: later })
            .where(and(eq(videoJobs.userId, userId), eq(videoJobs.requestId, 'moved')))
            .returning();
          if (!moved) throw new Error('No job to move');
          await uploads.releaseClaimConsumed(userId, moved.id, later, tx);
        });
        return { outcome: 'accepted', providerJobId: 'fixture-job-0b6c3c1e-9b0d-4a8f-8c3e-1d2f3a4b5c6d' };
      },
    };

    const result = await serviceWith(stub, { uploads: { ...uploads, releaseClaimConsumed } }).start(
      imageReservation(userId, 'moved', images),
    );

    const row = await onlyRowOf(userId);
    expect(row).toMatchObject({
      status: 'rejected',
      rejection: 'interrupted',
      finishedAt: later,
      providerJobId: null,
      submittedAt: null,
    });
    expect(result).toEqual({ outcome: 'created', job: row });
    expect(await holdsOf(images)).toEqual([consumedBy(row.id, later)]);
    expect(releaseClaimConsumed).not.toHaveBeenCalled();
  });
});
