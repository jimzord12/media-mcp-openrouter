import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { loadConfig } from '../../src/config.ts';
import { runMigrations } from '../../src/db/client.ts';
import { videoJobs } from '../../src/db/schema.ts';
import { createFakeOpenRouterClient, type FakeSubmitAnswer } from '../../src/openrouter/fake.ts';
import { createVideoJobService } from '../../src/videos/video-jobs.ts';
import { required } from '../support/config.ts';
import { type CapturedLog, captureLog } from '../support/log.ts';
import {
  claimedBy,
  createUserWithKey,
  faultBeforeRelease,
  fixtureProviderJobId,
  imageReservation,
  onlyVideoJobRow,
  rejectionOf,
  seedUpload,
  syntheticOpenRouterKey,
  syntheticUploadImage,
  textVideoPrompt,
  uploadHolds,
  videoKeyStore,
  videoUploads,
} from '../support/video-jobs.ts';
import { createTestDatabase } from './helpers.ts';

// What an operator reads about a submission whose end is not in the job's row. Every submission goes to the fake.

const warning = 'video submission outcome unknown';
const lostWrite = 'provider accepted the video job but its state could not be written';

/** One whole log line, so a field nobody expected fails the case. */
const logLine = (level: 'warn' | 'error', fields: Record<string, unknown>, msg: string) => ({
  level: level === 'warn' ? 40 : 50,
  time: expect.any(String),
  service: 'media-mcp-shared',
  ...fields,
  msg,
});

describe('VideoJobService start logging', () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  const db = () => database.handle.db;
  const fault = new Error('injected release fault');

  beforeAll(async () => {
    database = await createTestDatabase();
    await runMigrations(database.handle.db);
  });
  afterAll(() => database?.drop());
  // The total limit counts every user's jobs, so each case starts with none.
  beforeEach(async () => {
    await db().delete(videoJobs);
  });

  /** A user's reservation of one saved image, and a logging service; with `failWrite` every settling write fails. */
  async function arrange(submitVideo: FakeSubmitAnswer, { failWrite = false } = {}) {
    const log = captureLog();
    const fake = createFakeOpenRouterClient({ submitVideo });
    const uploads = videoUploads(db());
    const { userId } = await createUserWithKey(db());
    const image = await syntheticUploadImage('png', { width: 9 });
    const saved = await seedUpload(db(), uploads, userId, { image });
    const service = createVideoJobService(db(), {
      config: loadConfig(required),
      openRouter: fake,
      keyStore: videoKeyStore(db()),
      uploads: failWrite ? faultBeforeRelease(uploads, fault).uploads : uploads,
      logger: log.logger,
    });
    const secrets = [
      syntheticOpenRouterKey,
      textVideoPrompt,
      Buffer.from(image.bytes).toString('base64'),
      saved.reference,
    ];
    return { log, fake, service, userId, saved, secrets, reservation: imageReservation(userId, 'logged', [saved]) };
  }

  function expectNothingLeaked(log: CapturedLog, secrets: readonly string[]) {
    for (const secret of secrets) expect(log.text()).not.toContain(secret);
  }

  it.each(['timeout', 'unreadable'] as const)(
    'warns once with the job and the cause when the outcome is unknown: %s',
    async (cause) => {
      const { log, service, reservation, secrets } = await arrange({ answer: cause });

      const { job } = await service.start(reservation);

      expect(job.status).toBe('submit_unknown');
      expect(log.records()).toEqual([logLine('warn', { jobId: job.id, cause }, warning)]);
      expectNothingLeaked(log, secrets);
    },
  );

  it('warns of an unknown outcome also when its write fails, and logs nothing else', async () => {
    const { log, service, reservation, userId, secrets } = await arrange({ answer: 'timeout' }, { failWrite: true });

    expect(await rejectionOf(service.start(reservation))).toBe(fault);

    const job = await onlyVideoJobRow(db(), userId);
    expect(job.status).toBe('reserved');
    expect(log.records()).toEqual([logLine('warn', { jobId: job.id, cause: 'timeout' }, warning)]);
    expectNothingLeaked(log, secrets);
  });

  it('logs the provider job ID once when the write after an accepted submission fails, and a retry sends nothing', async () => {
    const { log, fake, service, reservation, userId, saved, secrets } = await arrange(
      { answer: 'accept' },
      { failWrite: true },
    );

    expect(await rejectionOf(service.start(reservation))).toBe(fault);

    const job = await onlyVideoJobRow(db(), userId);
    expect(job).toMatchObject({ status: 'reserved', providerJobId: null });
    expect(await uploadHolds(db(), [saved.reference])).toEqual([claimedBy(job.id)]);
    const expected = [
      logLine('error', { jobId: job.id, providerJobId: expect.stringMatching(fixtureProviderJobId) }, lostWrite),
    ];
    expect(log.records()).toEqual(expected);

    expect(await service.start(reservation)).toEqual({ outcome: 'existing', job });
    expect(fake.submissions).toHaveLength(1);
    expect(log.records()).toEqual(expected);
    expectNothingLeaked(log, secrets);
  });

  it.each([
    { answer: { answer: 'accept' }, status: 'submitted' },
    { answer: { answer: 'refuse', status: 402 }, status: 'rejected' },
  ] as const)('logs nothing for a job that settles as $status', async ({ answer, status }) => {
    const { log, service, reservation } = await arrange(answer);

    expect((await service.start(reservation)).job.status).toBe(status);

    // No line at all, so no key, prompt or image either.
    expect(log.text()).toBe('');
  });
});
