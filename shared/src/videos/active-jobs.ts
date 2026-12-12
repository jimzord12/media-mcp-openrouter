import { and, eq, gt, gte, ne, or, type SQL, sql } from 'drizzle-orm';
import { videoJobs } from '../db/schema.ts';

/** A fake `reserved` job stops being active when reserved more than this long ago. */
export const fakeReservationActiveMs = 60_000;
/** A fake `submitted` job stops being active this long after it was submitted. */
export const fakeSubmissionActiveMs = 5_000;

/**
 * The SQL condition on `video_jobs` that a job is active at `now` (the injected clock's value, never the
 * database's). The cut-offs are computed here and passed as timestamp parameters. `rejected` and `completed`
 * jobs are never active; an OpenRouter job holds its place until its outcome is known.
 */
export function activeVideoJob(now: Date): SQL {
  const reservedSince = new Date(now.getTime() - fakeReservationActiveMs);
  const submittedSince = new Date(now.getTime() - fakeSubmissionActiveMs);
  return sql`(${or(
    eq(videoJobs.status, 'submit_unknown'),
    and(eq(videoJobs.status, 'reserved'), or(ne(videoJobs.provider, 'fake'), gte(videoJobs.createdAt, reservedSince))),
    and(
      eq(videoJobs.status, 'submitted'),
      or(ne(videoJobs.provider, 'fake'), gt(videoJobs.submittedAt, submittedSince)),
    ),
  )})`;
}
