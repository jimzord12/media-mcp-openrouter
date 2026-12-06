import { and, eq } from 'drizzle-orm';
import type { Database } from '../db/client.ts';
import { type FixtureJob, fixtureJobInsertSchema, fixtureJobs } from '../db/schema.ts';
import { AppError } from '../errors.ts';
import type { Principal } from '../users/service.ts';

/** Refusals are thrown as exposed application errors, the same way the user service reports them. */
export interface FixtureJobService {
  submit(owner: Principal, input: { requestId: string; prompt: string }): Promise<FixtureJob>;
  lookup(owner: Principal, requestId: string): Promise<FixtureJob>;
  /**
   * Every user's job with this request ID: at most one per user. This read crosses users on
   * purpose and exists only for signed playback-link verification, where the signature picks
   * the owner. Nothing else may use it.
   */
  findByRequestId(requestId: string): Promise<FixtureJob[]>;
}

/**
 * Zero-cost transport jobs. Every statement but `findByRequestId` filters on the owner, so one
 * user's request ID is invisible to another and can be reused by them independently.
 */
export function createFixtureJobService(db: Database): FixtureJobService {
  const read = async (owner: Principal, requestId: string): Promise<FixtureJob | undefined> => {
    const [job] = await db
      .select()
      .from(fixtureJobs)
      .where(and(eq(fixtureJobs.userId, owner.userId), eq(fixtureJobs.requestId, requestId)));
    return job;
  };

  return {
    async submit(owner, input) {
      const values = fixtureJobInsertSchema.parse({ ...input, userId: owner.userId, representation: 'none' });
      // The first write wins. A retry reads it back and must match it exactly.
      await db.insert(fixtureJobs).values(values).onConflictDoNothing();
      const job = await read(owner, input.requestId);
      if (!job || job.prompt !== input.prompt) {
        throw new AppError('conflict', 'Request ID already has different inputs.', { status: 409, expose: true });
      }
      return job;
    },

    async lookup(owner, requestId) {
      const job = await read(owner, requestId);
      // Another user's request ID gets the same answer as one that was never used.
      if (!job) throw new AppError('not_found', 'Unknown request ID.', { status: 404, expose: true });
      return job;
    },

    async findByRequestId(requestId) {
      return db.select().from(fixtureJobs).where(eq(fixtureJobs.requestId, requestId));
    },
  };
}
