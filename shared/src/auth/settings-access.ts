import { createHmac } from 'node:crypto';
import { and, eq, exists, gt, isNotNull, isNull, lte, or } from 'drizzle-orm';
import type { Database } from '../db/client.ts';
import { settingsGrants, settingsSessions, users } from '../db/schema.ts';
import type { Principal } from '../users/service.ts';
import { hashToken, issueSecret, secretsMatch } from './secrets.ts';

const grantPrefix = 'mmgr_';
const sessionPrefix = 'mmss_';
const grantPattern = /^mmgr_[A-Za-z0-9_-]{43}$/;
const sessionPattern = /^mmss_[A-Za-z0-9_-]{43}$/;
const grantLifetimeMs = 10 * 60_000;
export const sessionLifetimeMs = 30 * 60_000;
const csrfLabel = 'media-mcp settings csrf v1';

/** A session opened by redeeming a grant. `session` is the raw value, handed out once. */
export interface RedeemedGrant {
  userId: string;
  session: string;
  expiresAt: Date;
}

export interface SettingsAccess {
  /** A new single-use grant for a settings link. */
  issueGrant(userId: string): Promise<string>;
  /** Spends a grant and opens a session, or returns null for any grant that is not live. */
  redeemGrant(grant: string | undefined): Promise<RedeemedGrant | null>;
  /** The user a live session belongs to, or null. */
  authenticateSession(session: string | undefined): Promise<Principal | null>;
}

export function createSettingsAccess(db: Database, options: { now?: () => Date } = {}): SettingsAccess {
  const now = options.now ?? (() => new Date());

  // A grant or session lives only while its user is active and has not rotated the MCP token
  // since it was created, so revoking or rotating ends every open one at once.
  const userStillHolds = (table: typeof settingsGrants | typeof settingsSessions) =>
    exists(
      db
        .select({ id: users.id })
        .from(users)
        .where(and(eq(users.id, table.userId), eq(users.status, 'active'), lte(users.tokenIssuedAt, table.createdAt))),
    );

  return {
    async issueGrant(userId) {
      const issued = issueSecret(grantPrefix);
      const createdAt = now();
      await db.transaction(async (tx) => {
        await tx
          .delete(settingsGrants)
          .where(
            and(
              eq(settingsGrants.userId, userId),
              or(isNotNull(settingsGrants.usedAt), lte(settingsGrants.expiresAt, createdAt)),
            ),
          );
        await tx.insert(settingsGrants).values({
          tokenHash: issued.hash,
          userId,
          createdAt,
          expiresAt: new Date(createdAt.getTime() + grantLifetimeMs),
        });
      });
      return issued.secret;
    },

    async redeemGrant(grant) {
      if (!grant || !grantPattern.test(grant)) return null;
      const at = now();
      return db.transaction(async (tx) => {
        // One conditional update spends the grant, so of two concurrent redeems only one sees a row.
        const [spent] = await tx
          .update(settingsGrants)
          .set({ usedAt: at })
          .where(
            and(
              eq(settingsGrants.tokenHash, hashToken(grant)),
              isNull(settingsGrants.usedAt),
              gt(settingsGrants.expiresAt, at),
              userStillHolds(settingsGrants),
            ),
          )
          .returning({ userId: settingsGrants.userId });
        if (!spent) return null;

        await tx
          .delete(settingsSessions)
          .where(and(eq(settingsSessions.userId, spent.userId), lte(settingsSessions.expiresAt, at)));
        const issued = issueSecret(sessionPrefix);
        const expiresAt = new Date(at.getTime() + sessionLifetimeMs);
        await tx
          .insert(settingsSessions)
          .values({ tokenHash: issued.hash, userId: spent.userId, createdAt: at, expiresAt });
        return { userId: spent.userId, session: issued.secret, expiresAt };
      });
    },

    async authenticateSession(session) {
      if (!session || !sessionPattern.test(session)) return null;
      const [row] = await db
        .select({ userId: users.id, label: users.label })
        .from(settingsSessions)
        .innerJoin(users, eq(users.id, settingsSessions.userId))
        .where(
          and(
            eq(settingsSessions.tokenHash, hashToken(session)),
            gt(settingsSessions.expiresAt, now()),
            userStillHolds(settingsSessions),
          ),
        );
      return row ?? null;
    },
  };
}

/**
 * The CSRF token for a settings session. It is derived from the session value, which only
 * the session's cookie carries, so a page that cannot read the cookie cannot compute it.
 */
export function csrfTokenFor(session: string): string {
  return createHmac('sha256', session).update(csrfLabel).digest('base64url');
}

export function csrfTokenMatches(session: string, supplied: string): boolean {
  return secretsMatch(supplied, csrfTokenFor(session));
}
