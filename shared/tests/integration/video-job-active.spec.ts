import { and, count, eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { runMigrations } from '../../src/db/client.ts';
import { type NewVideoJob, videoJobs } from '../../src/db/schema.ts';
import { activeVideoJob, fakeReservationActiveMs, fakeSubmissionActiveMs } from '../../src/videos/active-jobs.ts';
import { createVideoUser, seedVideoJob } from '../support/video-jobs.ts';
import { createTestDatabase } from './helpers.ts';

// A fixed clock far from the database's own, so a predicate that read the database clock would get every
// time-bound case wrong.
const now = new Date('2026-03-01T12:00:00.000Z');
const ago = (ms: number) => new Date(now.getTime() - ms);
const second = 1000;
const hour = 3_600_000;

/** The case, whether it is active at `now`, and the row's values. */
type Case = [string, boolean, Partial<NewVideoJob>];

const cases: Case[] = [
  ['a fake reserved job reserved exactly 60 s ago', true, { status: 'reserved', createdAt: ago(60 * second) }],
  ['a fake reserved job reserved 60.1 s ago', false, { status: 'reserved', createdAt: ago(60_100) }],
  [
    'an openrouter reserved job reserved 1 hour ago',
    true,
    { status: 'reserved', provider: 'openrouter', createdAt: ago(hour) },
  ],
  [
    'a fake submitted job submitted 4.9 s ago',
    true,
    { status: 'submitted', createdAt: ago(10 * second), submittedAt: ago(4900) },
  ],
  [
    'a fake submitted job submitted 5.0 s ago',
    false,
    { status: 'submitted', createdAt: ago(10 * second), submittedAt: ago(5000) },
  ],
  [
    'an openrouter submitted job submitted 1 hour ago',
    true,
    { status: 'submitted', provider: 'openrouter', createdAt: ago(hour + second), submittedAt: ago(hour) },
  ],
  ['a fake submit_unknown job reserved 1 hour ago', true, { status: 'submit_unknown', createdAt: ago(hour) }],
  ['a fake rejected job', false, { status: 'rejected', createdAt: ago(second) }],
  ['an openrouter rejected job', false, { status: 'rejected', provider: 'openrouter', createdAt: ago(second) }],
  ['a fake completed job', false, { status: 'completed', createdAt: ago(2 * second), submittedAt: ago(second) }],
  [
    'an openrouter completed job',
    false,
    { status: 'completed', provider: 'openrouter', createdAt: ago(2 * second), submittedAt: ago(second) },
  ],
];

describe('activeVideoJob', () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let userId: string;

  beforeAll(async () => {
    database = await createTestDatabase();
    await runMigrations(database.handle.db);
    userId = await createVideoUser(database.handle.db);
  });
  afterAll(() => database?.drop());

  it('keeps a fake reservation active for 60 s and a fake submission for 5 s', () => {
    expect(fakeReservationActiveMs).toBe(60_000);
    expect(fakeSubmissionActiveMs).toBe(5_000);
  });

  it.each(cases)('treats %s as active: %s', async (_name, active, values) => {
    const job = await seedVideoJob(database.handle.db, { ...values, userId });
    const [row] = await database.handle.db
      .select({ n: count() })
      .from(videoJobs)
      .where(and(eq(videoJobs.id, job.id), activeVideoJob(now)));
    expect(row?.n).toBe(active ? 1 : 0);
  });

  it('counts exactly the active rows among all of them', async () => {
    const [row] = await database.handle.db.select({ n: count() }).from(videoJobs).where(activeVideoJob(now));
    const [all] = await database.handle.db.select({ n: count() }).from(videoJobs);
    expect(all?.n).toBe(cases.length);
    expect(row?.n).toBe(cases.filter(([, active]) => active).length);
  });

  it('judges the same rows by the clock it is given', async () => {
    // Three minutes later, only the jobs that stay active whatever their age still count.
    const later = new Date(now.getTime() + 3 * 60 * second);
    const [row] = await database.handle.db.select({ n: count() }).from(videoJobs).where(activeVideoJob(later));
    expect(row?.n).toBe(3);
  });
});
