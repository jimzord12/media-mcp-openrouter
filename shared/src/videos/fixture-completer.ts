import { and, eq, not } from 'drizzle-orm';
import type { DatabaseTransaction } from '../db/client.ts';
import { videoJobs } from '../db/schema.ts';
import type { UploadService } from '../uploads/service.ts';
import { activeVideoJob } from './active-jobs.ts';

export type FixtureCompleterUploads = Pick<UploadService, 'releaseClaimConsumed'>;

/** The IDs of the jobs it moved. */
export interface FixtureCompletion {
  completed: string[];
  interrupted: string[];
}

/**
 * Ends the fake jobs that are no longer active at `at`, every user's. Runs on `tx`; reads no clock itself.
 * Its only time condition is `not activeVideoJob(at)`, so a job it leaves is still active and one it moves is not.
 * Each update is guarded on the status, so a move that committed first wins: under read committed, an update that
 * waited on a row re-checks its `where` on the new row and updates nothing.
 * https://www.postgresql.org/docs/18/transaction-iso.html#XACT-READ-COMMITTED
 */
export async function completeFixtureJobs(
  tx: DatabaseTransaction,
  at: Date,
  uploads: FixtureCompleterUploads,
): Promise<FixtureCompletion> {
  const completed = await tx
    .update(videoJobs)
    .set({ status: 'completed', finishedAt: at })
    .where(and(eq(videoJobs.provider, 'fake'), eq(videoJobs.status, 'submitted'), not(activeVideoJob(at))))
    .returning({ id: videoJobs.id });

  const interrupted = await tx
    .update(videoJobs)
    .set({ status: 'rejected', rejection: 'interrupted', finishedAt: at })
    .where(and(eq(videoJobs.provider, 'fake'), eq(videoJobs.status, 'reserved'), not(activeVideoJob(at))))
    .returning({ id: videoJobs.id, userId: videoJobs.userId });
  // A job's ID is the claim ID of its uploads.
  for (const job of interrupted) {
    await uploads.releaseClaimConsumed(job.userId, job.id, at, tx);
  }

  return { completed: completed.map(({ id }) => id), interrupted: interrupted.map(({ id }) => id) };
}
