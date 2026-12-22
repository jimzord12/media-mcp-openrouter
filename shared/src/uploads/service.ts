import { randomUUID } from 'node:crypto';
import { and, eq, gt, isNull, lte, sql, sum } from 'drizzle-orm';
import { hashToken, issueSecret } from '../auth/secrets.ts';
import { defaultUploadTempByteLimit, defaultUploadUnclaimedTtlSeconds } from '../config.ts';
import type { Database, DatabaseTransaction } from '../db/client.ts';
import { type UploadRole, uploadGrants, uploadRoles, uploads, users } from '../db/schema.ts';
import { AppError } from '../errors.ts';
import type { UploadImageMimeType, ValidatedUploadImage } from './image.ts';
import { type UploadObjectStore, uploadObjectKey } from './objects.ts';

export { type UploadRole, uploadRoles };

const grantPrefix = 'mmug_';
const grantPattern = /^mmug_[A-Za-z0-9_-]{43}$/;
const referencePrefix = 'mmup_';
const referencePattern = /^mmup_([0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})$/;
const grantLifetimeMs = 10 * 60_000;
const writeStartWindowMs = 30_000;
const pendingUploadCleanupDelayMs = 120_000;
const cleanupBatchSize = 16;
const cleanupRetryMs = 30_000;

type UploadRow = typeof uploads.$inferSelect;
type UploadTransaction = Parameters<Parameters<Database['transaction']>[0]>[0];

export interface UploadMetadata {
  reference: string;
  role: UploadRole;
  contentType: UploadImageMimeType;
  byteLength: number;
  width: number;
  height: number;
}

export interface UploadService {
  issueGrant(userId: string, mcpTokenHash: string): Promise<{ grant: string; expiresAt: Date }>;
  isGrantEligible(grant: string | undefined): Promise<boolean>;
  saveUpload(grant: string, role: UploadRole, image: ValidatedUploadImage): Promise<UploadMetadata>;
  inspect(userId: string, reference: string): Promise<UploadMetadata>;
  /** With `tx`, on the caller's transaction: a video job claims its uploads in the transaction that inserts it. */
  claim(userId: string, reference: string, claimId: string, tx?: UploadTransaction): Promise<UploadMetadata>;
  readClaimed(userId: string, reference: string, claimId: string): Promise<UploadMetadata & { bytes: Buffer }>;
  /** Only call after the durable job no longer needs the upload. Safe to repeat after cleanup. */
  releaseConsumed(userId: string, reference: string, claimId: string): Promise<void>;
  /**
   * Releases as consumed every upload `userId` owns that is claimed by `claimId` and not yet consumed, on the
   * caller's transaction, at the caller's `at`. Returns how many it released; 0 is not an error.
   */
  releaseClaimConsumed(userId: string, claimId: string, at: Date, tx: DatabaseTransaction): Promise<number>;
  cleanup(): Promise<{ reclaimed: number; failed: number }>;
}

function grantUnavailable(): AppError {
  return new AppError('not_found', 'Upload link is no longer available', { status: 404, expose: true });
}

function referenceUnavailable(): AppError {
  return new AppError('not_found', 'Upload reference is unavailable', { status: 404, expose: true });
}

function storageUnavailable(): AppError {
  return new AppError('not_ready', 'Upload storage is unavailable', { status: 503, expose: true });
}

function addMilliseconds(at: Date, milliseconds: number): Date {
  return new Date(at.getTime() + milliseconds);
}

function ownedUpload(userId: string, reference: string) {
  const id = referencePattern.exec(reference)?.[1];
  if (!id) throw referenceUnavailable();
  return and(eq(uploads.id, id), eq(uploads.userId, userId));
}

function metadata({ id, role, contentType, byteLength, width, height }: UploadRow): UploadMetadata {
  return { reference: referencePrefix + id, role, contentType, byteLength, width, height };
}

function unclaimed(at: Date) {
  return and(isNull(uploads.claimId), gt(uploads.expiresAt, at));
}

function activeToken(userId: string, mcpTokenHash: string) {
  return and(eq(users.id, userId), eq(users.status, 'active'), eq(users.tokenHash, mcpTokenHash));
}

function eligibleGrant(database: Pick<Database, 'select'>, grant: string, at: Date) {
  return database
    .select({ userId: uploadGrants.userId, mcpTokenHash: uploadGrants.mcpTokenHash, expiresAt: uploadGrants.expiresAt })
    .from(uploadGrants)
    .innerJoin(users, eq(users.id, uploadGrants.userId))
    .where(
      and(
        eq(uploadGrants.tokenHash, hashToken(grant)),
        isNull(uploadGrants.usedAt),
        gt(uploadGrants.expiresAt, at),
        eq(users.status, 'active'),
        eq(users.tokenHash, uploadGrants.mcpTokenHash),
      ),
    );
}

export function createUploadService(
  db: Database,
  objects: UploadObjectStore,
  {
    now = () => new Date(),
    unclaimedTtlMs = defaultUploadUnclaimedTtlSeconds * 1000,
    tempByteLimit = defaultUploadTempByteLimit,
  }: { now?: () => Date; unclaimedTtlMs?: number; tempByteLimit?: number } = {},
): UploadService {
  const namespace = objects.namespace;
  const onTarget = namespace === null ? sql`false` : eq(uploads.storageNamespace, namespace);

  async function reserveUpload(grant: string, role: UploadRole, image: ValidatedUploadImage, storageNamespace: string) {
    return db.transaction(
      async (tx) => {
        // Serialize the sum and insertion across replicas. The transaction releases the lock before any PUT.
        // https://www.postgresql.org/docs/18/explicit-locking.html#ADVISORY-LOCKS
        await tx.execute(sql`select pg_advisory_xact_lock(71381656, 1)`);
        // The row locks make spending single-use and serialize it with rotation/revocation.
        const [eligible] = await eligibleGrant(tx, grant, now()).for('update');
        const at = now();
        if (!eligible || eligible.expiresAt <= at) throw grantUnavailable();

        const [usage] = await tx.select({ bytes: sum(uploads.byteLength) }).from(uploads);
        if (Number(usage?.bytes ?? 0) + image.bytes.length > tempByteLimit) {
          throw new AppError('not_ready', 'Temporary upload storage is full', { status: 429, expose: true });
        }

        const id = randomUUID();
        await tx.insert(uploads).values({
          id,
          userId: eligible.userId,
          objectKey: uploadObjectKey(id),
          storageNamespace,
          role,
          contentType: image.contentType,
          byteLength: image.bytes.length,
          width: image.width,
          height: image.height,
          cleanupAfter: addMilliseconds(at, pendingUploadCleanupDelayMs),
        });
        await tx
          .update(uploadGrants)
          .set({ usedAt: at })
          .where(eq(uploadGrants.tokenHash, hashToken(grant)));
        return { id, userId: eligible.userId, mcpTokenHash: eligible.mcpTokenHash };
      },
      { isolationLevel: 'read committed' },
    );
  }

  async function cleanupOne(tickAt: Date): Promise<'reclaimed' | 'failed' | null> {
    return db.transaction(async (tx) => {
      // Row locks exclude in-flight writers and competing cleaners, and guard against claiming during deletion.
      // https://www.postgresql.org/docs/18/sql-select.html#SQL-FOR-UPDATE-SHARE
      const [row] = await tx
        .select({ id: uploads.id, objectKey: uploads.objectKey })
        .from(uploads)
        .where(and(onTarget, lte(uploads.cleanupAfter, tickAt)))
        .orderBy(uploads.cleanupAfter, uploads.id)
        .limit(1)
        .for('update', { skipLocked: true });
      if (!row) return null;

      try {
        await objects.deleteAllVersions(row.objectKey);
      } catch {
        // Hold the byte reservation and let the next due key get a turn.
        await tx
          .update(uploads)
          .set({ cleanupAfter: addMilliseconds(now(), cleanupRetryMs) })
          .where(eq(uploads.id, row.id));
        return 'failed';
      }
      await tx.delete(uploads).where(eq(uploads.id, row.id));
      return 'reclaimed';
    });
  }

  return {
    async issueGrant(userId, mcpTokenHash) {
      if (namespace === null) throw storageUnavailable();
      const issued = issueSecret(grantPrefix);
      return db.transaction(async (tx) => {
        const [owner] = await tx
          .select({ id: users.id })
          .from(users)
          .where(activeToken(userId, mcpTokenHash))
          .for('share');
        if (!owner) throw new AppError('unauthorized', 'Unauthorized', { status: 401, expose: true });
        const expiresAt = addMilliseconds(now(), grantLifetimeMs);
        await tx.insert(uploadGrants).values({ tokenHash: issued.hash, userId, mcpTokenHash, expiresAt });
        return { grant: issued.secret, expiresAt };
      });
    },

    async isGrantEligible(grant) {
      if (!grant || !grantPattern.test(grant)) return false;
      const [eligible] = await eligibleGrant(db, grant, now());
      if (eligible && namespace === null) throw storageUnavailable();
      return eligible !== undefined;
    },

    async saveUpload(grant, role, image) {
      if (!grantPattern.test(grant)) throw grantUnavailable();
      if (!uploadRoles.includes(role)) {
        throw new AppError('invalid_request', 'Choose a valid image role', { status: 400, expose: true });
      }
      if (namespace === null) throw storageUnavailable();

      const reservation = await reserveUpload(grant, role, image, namespace);
      return db.transaction(async (tx) => {
        const [row] = await tx
          .select()
          .from(uploads)
          .where(and(eq(uploads.id, reservation.id), onTarget))
          .for('update');
        // Start the PUT early enough to leave time for a remote commit after a local timeout.
        if (
          !row?.cleanupAfter ||
          row.cleanupAfter.getTime() - now().getTime() < pendingUploadCleanupDelayMs - writeStartWindowMs
        ) {
          throw storageUnavailable();
        }

        let versionId: string;
        try {
          ({ versionId } = await objects.put(row.objectKey, image.bytes, row.contentType));
        } catch {
          throw storageUnavailable();
        }

        const [owner] = await tx
          .select({ id: users.id })
          .from(users)
          .where(activeToken(reservation.userId, reservation.mcpTokenHash))
          .for('share');
        if (!owner) throw grantUnavailable();

        const expiresAt = addMilliseconds(now(), unclaimedTtlMs);
        await tx.update(uploads).set({ versionId, expiresAt, cleanupAfter: expiresAt }).where(eq(uploads.id, row.id));
        return metadata(row);
      });
    },

    async inspect(userId, reference) {
      const [row] = await db
        .select()
        .from(uploads)
        .where(and(ownedUpload(userId, reference), onTarget, unclaimed(now())));
      if (!row) throw referenceUnavailable();
      return metadata(row);
    },

    async claim(userId, reference, claimId, tx) {
      const owned = and(ownedUpload(userId, reference), onTarget);
      async function claimInTransaction(transaction: UploadTransaction) {
        const [row] = await transaction.select().from(uploads).where(owned).for('update');
        if (!row?.expiresAt || row.consumedAt) throw referenceUnavailable();
        if (row.claimId === claimId) return metadata(row);
        // Check the deadline after obtaining the lock. A cleanup attempt can hold it past expiration.
        if (row.claimId !== null || row.expiresAt <= now()) throw referenceUnavailable();
        await transaction.update(uploads).set({ claimId, cleanupAfter: null }).where(eq(uploads.id, row.id));
        return metadata(row);
      }
      return tx ? claimInTransaction(tx) : db.transaction(claimInTransaction);
    },

    async readClaimed(userId, reference, claimId) {
      const owned = and(ownedUpload(userId, reference), onTarget);
      return db.transaction(async (tx) => {
        const [row] = await tx
          .select()
          .from(uploads)
          .where(and(owned, eq(uploads.claimId, claimId), isNull(uploads.consumedAt)))
          .for('share');
        if (!row?.versionId) throw referenceUnavailable();
        const bytes = await objects.read(row.objectKey, row.versionId, row.byteLength);
        return { ...metadata(row), bytes };
      });
    },

    async releaseConsumed(userId, reference, claimId) {
      const at = now();
      await db
        .update(uploads)
        .set({ consumedAt: at, cleanupAfter: at })
        .where(and(ownedUpload(userId, reference), eq(uploads.claimId, claimId), isNull(uploads.consumedAt)));
    },

    // The caller's instant and transaction, so the job's move and its uploads' release commit or roll back together.
    async releaseClaimConsumed(userId, claimId, at, tx) {
      const released = await tx
        .update(uploads)
        .set({ consumedAt: at, cleanupAfter: at })
        .where(and(eq(uploads.userId, userId), eq(uploads.claimId, claimId), isNull(uploads.consumedAt)));
      return released.rowCount ?? 0;
    },

    async cleanup() {
      const tickAt = now();
      await db.delete(uploadGrants).where(lte(uploadGrants.expiresAt, tickAt));
      const result = { reclaimed: 0, failed: 0 };
      if (namespace === null) return result;
      for (let index = 0; index < cleanupBatchSize; index++) {
        const outcome = await cleanupOne(tickAt);
        if (!outcome) break;
        result[outcome]++;
      }
      return result;
    },
  };
}
