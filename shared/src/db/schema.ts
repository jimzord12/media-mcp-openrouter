import { sql } from 'drizzle-orm';
import { check, index, pgTable, primaryKey, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { createInsertSchema } from 'drizzle-zod';
import { z } from 'zod';

/** Provisioned accounts. This table is the allowlist: there is no other way to gain access. */
export const users = pgTable(
  'users',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    label: text('label').notNull().unique(),
    status: text('status', { enum: ['active', 'revoked'] })
      .notNull()
      .default('active'),
    // SHA-256 of the access token. The token itself is never stored. Null once revoked.
    tokenHash: text('token_hash').unique(),
    // Last four characters, so the admin can tell which token a user holds.
    tokenHint: text('token_hint'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    tokenIssuedAt: timestamp('token_issued_at', { withTimezone: true }),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
  },
  (table) => [check('users_active_has_token', sql`(${table.status} = 'active') = (${table.tokenHash} is not null)`)],
);

export type User = typeof users.$inferSelect;

/** Deterministic transport jobs, ported from the Sites Worker. Request IDs are scoped to their owner. */
export const fixtureJobs = pgTable(
  'fixture_jobs',
  {
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    requestId: text('request_id').notNull(),
    prompt: text('prompt').notNull(),
    representation: text('representation').notNull(),
    imageSha256: text('image_sha256'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.requestId] })],
);

// The input rules for a job live here once. The insert schema and the tool input both use them.
export const requestIdSchema = z.string().regex(/^[A-Za-z0-9_-]{1,80}$/);
export const promptSchema = z.string().min(1).max(4000);

export const fixtureJobInsertSchema = createInsertSchema(fixtureJobs, {
  requestId: requestIdSchema,
  prompt: promptSchema,
  imageSha256: z
    .string()
    .regex(/^[0-9a-f]{64}$/)
    .nullish(),
});

export type FixtureJob = typeof fixtureJobs.$inferSelect;

/**
 * Each user's own OpenRouter key, AES-256-GCM encrypted and bound to the user and revision.
 * A cleared key keeps its row with null key columns and a new revision. No row means never set.
 */
export const openrouterKeys = pgTable(
  'openrouter_keys',
  {
    userId: uuid('user_id')
      .primaryKey()
      .references(() => users.id, { onDelete: 'cascade' }),
    // Changes on every set, replace and clear, so a stale form or job cannot act on a newer key.
    revision: uuid('revision').notNull(),
    // Base64 AES-GCM output with its tag appended, and the base64 12-byte IV.
    ciphertext: text('ciphertext'),
    iv: text('iv'),
    lastFour: text('last_four'),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    check(
      'openrouter_keys_all_or_none',
      sql`(${table.ciphertext} is null) = (${table.iv} is null) and (${table.iv} is null) = (${table.lastFour} is null)`,
    ),
  ],
);

export type OpenrouterKey = typeof openrouterKeys.$inferSelect;

// Grants and sessions are stored by SHA-256 only. Their times come from the application clock,
// the same one that stamps `users.token_issued_at`, so a token rotation can be compared with them.

/** Single-use setup grants carried by settings links. */
export const settingsGrants = pgTable(
  'settings_grants',
  {
    tokenHash: text('token_hash').primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    usedAt: timestamp('used_at', { withTimezone: true }),
  },
  (table) => [index('settings_grants_user_id_idx').on(table.userId)],
);

/** Short-lived settings page sessions, opened by redeeming a grant. */
export const settingsSessions = pgTable(
  'settings_sessions',
  {
    tokenHash: text('token_hash').primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  },
  (table) => [index('settings_sessions_user_id_idx').on(table.userId)],
);
