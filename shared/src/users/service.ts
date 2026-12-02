import { and, asc, eq } from 'drizzle-orm';
import { z } from 'zod';
import { hashToken, issueToken, isWellFormedToken } from '../auth/secrets.ts';
import type { Database } from '../db/client.ts';
import { type User, users } from '../db/schema.ts';
import { AppError } from '../errors.ts';

export const userLabelSchema = z
  .string()
  .trim()
  .min(1)
  .max(80)
  .regex(/^[\p{L}\p{N} ._@-]+$/u);

/** The authenticated caller. Every owned resource is read and written through this identity. */
export interface Principal {
  userId: string;
  label: string;
}

export interface UserSummary {
  id: string;
  label: string;
  status: 'active' | 'revoked';
  token_hint: string | null;
  created_at: string;
  token_issued_at: string | null;
  revoked_at: string | null;
}

function summarize(user: User): UserSummary {
  return {
    id: user.id,
    label: user.label,
    status: user.status,
    token_hint: user.tokenHint,
    created_at: user.createdAt.toISOString(),
    token_issued_at: user.tokenIssuedAt?.toISOString() ?? null,
    revoked_at: user.revokedAt?.toISOString() ?? null,
  };
}

const uniqueViolation = '23505';
const isUniqueViolation = (error: unknown): boolean =>
  [error, (error as { cause?: unknown } | null)?.cause].some(
    (candidate) => (candidate as { code?: unknown } | null | undefined)?.code === uniqueViolation,
  );

export interface UserService {
  create(label: string): Promise<{ user: UserSummary; token: string }>;
  list(): Promise<UserSummary[]>;
  rotateToken(id: string): Promise<{ user: UserSummary; token: string }>;
  revoke(id: string): Promise<UserSummary>;
  authenticate(token: string | undefined): Promise<Principal | null>;
}

export function createUserService(db: Database): UserService {
  async function requireExisting(id: string): Promise<User> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    if (!user) throw new AppError('not_found', 'User not found', { status: 404, expose: true });
    return user;
  }

  return {
    async create(label) {
      const issued = issueToken();
      try {
        const [user] = await db
          .insert(users)
          .values({ label, tokenHash: issued.hash, tokenHint: issued.hint, tokenIssuedAt: new Date() })
          .returning();
        if (!user) throw new AppError('internal', 'User insert returned no row');
        return { user: summarize(user), token: issued.token };
      } catch (error) {
        if (isUniqueViolation(error)) {
          throw new AppError('conflict', 'A user with this label already exists', { status: 409, expose: true });
        }
        throw error;
      }
    },

    async list() {
      return (await db.select().from(users).orderBy(asc(users.createdAt), asc(users.id))).map(summarize);
    },

    // One UPDATE swaps the hash, so the old token stops working in the same instant the new one starts.
    async rotateToken(id) {
      const issued = issueToken();
      const [user] = await db
        .update(users)
        .set({ tokenHash: issued.hash, tokenHint: issued.hint, tokenIssuedAt: new Date() })
        .where(and(eq(users.id, id), eq(users.status, 'active')))
        .returning();
      if (user) return { user: summarize(user), token: issued.token };
      await requireExisting(id);
      throw new AppError('conflict', 'User is revoked', { status: 409, expose: true });
    },

    async revoke(id) {
      const [user] = await db
        .update(users)
        .set({ status: 'revoked', tokenHash: null, tokenHint: null, revokedAt: new Date() })
        .where(and(eq(users.id, id), eq(users.status, 'active')))
        .returning();
      // Revoking twice is a no-op that reports the stored state.
      return summarize(user ?? (await requireExisting(id)));
    },

    async authenticate(token) {
      if (!token || !isWellFormedToken(token)) return null;
      const [user] = await db
        .select({ id: users.id, label: users.label })
        .from(users)
        .where(and(eq(users.tokenHash, hashToken(token)), eq(users.status, 'active')));
      return user ? { userId: user.id, label: user.label } : null;
    },
  };
}
