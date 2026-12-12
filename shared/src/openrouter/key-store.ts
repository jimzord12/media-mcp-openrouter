import { randomUUID } from 'node:crypto';
import { and, eq } from 'drizzle-orm';
import type { Database } from '../db/client.ts';
import { type OpenrouterKey, openrouterKeys, users } from '../db/schema.ts';
import { AppError } from '../errors.ts';
import { openKey, requireSecret, sealKey } from './key-crypto.ts';

/** The revision of a user who has never stored a key, as in the Sites Worker. */
const initialRevision = 'initial';

export type DatabaseTransaction = Parameters<Parameters<Database['transaction']>[0]>[0];

/** Whether the user has video jobs that a key change would strand. Runs inside the change's transaction. */
export type HasActiveJobs = (tx: DatabaseTransaction, userId: string) => Promise<boolean>;

export interface KeyChangeHookContext {
  userId: string;
}

/** Test-only. Production wiring never passes it; no setting enables it. Runs inside the change's transaction. */
export interface KeyStoreTestHooks {
  afterUserLock?: (context: KeyChangeHookContext) => Promise<void>;
}

/** Masked key state. It never holds the key. */
export interface KeyStatus {
  configured: boolean;
  lastFour: string | null;
  revision: string;
}

export interface KeyStore {
  status(userId: string): Promise<KeyStatus>;
  /** The current key and its revision, or null when none is stored. */
  readCurrent(userId: string): Promise<{ revision: string; apiKey: string } | null>;
  /** Sets, replaces or (with null) clears the key, if the caller saw the current revision. */
  change(userId: string, expectedRevision: string, apiKey: string | null): Promise<KeyStatus>;
  /** The key a job was accepted with, or null once that revision has been replaced or cleared. */
  readForJob(userId: string, revision: string): Promise<string | null>;
}

function statusOf(row: OpenrouterKey | undefined): KeyStatus {
  if (!row) return { configured: false, lastFour: null, revision: initialRevision };
  return { configured: row.ciphertext !== null, lastFour: row.lastFour, revision: row.revision };
}

export function createKeyStore(
  db: Database,
  options: { encryptionSecret: string; hasActiveJobs: HasActiveJobs; hooks?: KeyStoreTestHooks },
): KeyStore {
  const secret = Buffer.from(options.encryptionSecret, 'base64');
  requireSecret(secret);

  async function readRow(userId: string): Promise<OpenrouterKey | undefined> {
    const [row] = await db.select().from(openrouterKeys).where(eq(openrouterKeys.userId, userId));
    return row;
  }

  function decrypt(row: OpenrouterKey): string | null {
    if (row.ciphertext === null || row.iv === null) return null;
    return openKey(secret, { ciphertext: row.ciphertext, iv: row.iv }, { userId: row.userId, revision: row.revision });
  }

  return {
    async status(userId) {
      return statusOf(await readRow(userId));
    },

    async readCurrent(userId) {
      const row = await readRow(userId);
      const apiKey = row ? decrypt(row) : null;
      return row && apiKey !== null ? { revision: row.revision, apiKey } : null;
    },

    async change(userId, expectedRevision, apiKey) {
      // Read committed is named, as the job reservation's is, so a statement after the row lock's wait sees
      // what the holder committed (a job reserved meanwhile, or a new revision) whatever the server default.
      return db.transaction(
        async (tx) => {
          // The row lock serializes key changes and job reservations for this user.
          const [user] = await tx
            .select({ id: users.id })
            .from(users)
            .where(and(eq(users.id, userId), eq(users.status, 'active')))
            .for('update');
          if (!user) throw new AppError('unauthorized', 'Unknown or revoked user', { status: 401, expose: true });
          await options.hooks?.afterUserLock?.({ userId });

          const [current] = await tx.select().from(openrouterKeys).where(eq(openrouterKeys.userId, userId));
          if (statusOf(current).revision !== expectedRevision) {
            throw new AppError('stale_revision', 'The OpenRouter key changed since this form was loaded', {
              status: 409,
              expose: true,
            });
          }
          if (await options.hasActiveJobs(tx, userId)) {
            throw new AppError('active_jobs', 'The OpenRouter key cannot change while video jobs are active', {
              status: 409,
              expose: true,
            });
          }

          const revision = randomUUID();
          const sealed = apiKey === null ? null : sealKey(secret, apiKey, { userId, revision });
          const values = {
            revision,
            ciphertext: sealed?.ciphertext ?? null,
            iv: sealed?.iv ?? null,
            lastFour: apiKey === null ? null : apiKey.slice(-4),
            updatedAt: new Date(),
          };
          const [row] = await tx
            .insert(openrouterKeys)
            .values({ userId, ...values })
            .onConflictDoUpdate({ target: openrouterKeys.userId, set: values })
            .returning();
          return statusOf(row);
        },
        { isolationLevel: 'read committed' },
      );
    },

    // Deliberately checks neither the user's status nor any MCP token: a job accepted before
    // the user was revoked must still be able to finish with the key it was accepted under.
    async readForJob(userId, revision) {
      const row = await readRow(userId);
      return row && row.revision === revision ? decrypt(row) : null;
    },
  };
}
