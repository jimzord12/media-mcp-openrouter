import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadConfig } from '../../src/config.ts';
import { runMigrations } from '../../src/db/client.ts';
import { type NewVideoJob, type VideoJob, videoJobs } from '../../src/db/schema.ts';
import { createFakeOpenRouterClient } from '../../src/openrouter/fake.ts';
import { videoRequestFingerprint } from '../../src/videos/fingerprint.ts';
import { videoJobReply } from '../../src/videos/video-job-reply.ts';
import { createVideoJobService } from '../../src/videos/video-jobs.ts';
import { required } from '../support/config.ts';
import {
  createUserWithKey,
  seedVideoJob,
  textReservation,
  videoKeyStore,
  videoUploads,
} from '../support/video-jobs.ts';
import { createTestDatabase } from './helpers.ts';

// A retry under a used request ID with the same inputs: nothing is read, sent or written, whatever the job's state.
// Every job is a fake job seeded with the fingerprint of the retried input.

const clock = new Date('2026-03-01T12:00:00.000Z');
const secondsAgo = (seconds: number) => new Date(clock.getTime() - seconds * 1000);

type RetryCase = [string, Partial<NewVideoJob>, string];

const cases: RetryCase[] = [
  [
    'a freshly reserved job',
    { status: 'reserved', createdAt: secondsAgo(1) },
    'The request may or may not have reached the provider. It will not be sent again, and it holds a generation slot. This fixture job ends as rejected (interrupted) 60 seconds after it was reserved.',
  ],
  [
    'a submitted job',
    { status: 'submitted', createdAt: secondsAgo(3), submittedAt: secondsAgo(2) },
    'Accepted. This is a fixture job: it completes 5 seconds after acceptance and makes no video.',
  ],
  [
    'a submit_unknown job',
    { status: 'submit_unknown', createdAt: secondsAgo(3) },
    'The provider may have accepted the request. It will not be sent again, and it holds a generation slot.',
  ],
  [
    'a rejected job',
    { status: 'rejected', rejection: 'interrupted', createdAt: secondsAgo(600), finishedAt: secondsAgo(540) },
    'The service stopped before this job was submitted. It was not accepted as a job. Its slot is free. To try again, use a new request ID.',
  ],
  [
    'a completed job',
    { status: 'completed', createdAt: secondsAgo(600), submittedAt: secondsAgo(599), finishedAt: secondsAgo(594) },
    'The fixture job finished. It made no video, and its slot is free.',
  ],
];

describe('VideoJobService start on an identical retry', () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;

  beforeAll(async () => {
    database = await createTestDatabase();
    await runMigrations(database.handle.db);
  });
  afterAll(() => database?.drop());
  beforeEach(async () => {
    await database.handle.db.delete(videoJobs);
  });

  async function rowsOf(userId: string): Promise<VideoJob[]> {
    return database.handle.db.select().from(videoJobs).where(eq(videoJobs.userId, userId));
  }

  it.each(cases)('returns %s as existing, unchanged, with nothing read or sent', async (_name, values, meaning) => {
    const { userId } = await createUserWithKey(database.handle.db);
    const reservation = textReservation(userId, 'retried');
    const seeded = await seedVideoJob(database.handle.db, {
      ...values,
      userId,
      requestId: 'retried',
      fingerprint: videoRequestFingerprint(reservation.input),
      prompt: reservation.input.prompt,
    });
    const fake = createFakeOpenRouterClient();
    const keys = videoKeyStore(database.handle.db);
    const readForJob = vi.fn((user: string, revision: string) => keys.readForJob(user, revision));
    const service = createVideoJobService(database.handle.db, {
      config: loadConfig(required),
      now: () => clock,
      openRouter: fake,
      keyStore: { readForJob },
      uploads: videoUploads(database.handle.db),
    });

    const result = await service.start(reservation);

    expect(result).toEqual({ outcome: 'existing', job: seeded });
    expect(await rowsOf(userId)).toEqual([seeded]);
    expect(fake.submissions).toEqual([]);
    expect(readForJob).not.toHaveBeenCalled();
    expect(videoJobReply(result.job, { usedDefaultModel: false, audioWarning: false }).meaning).toBe(meaning);
  });
});
