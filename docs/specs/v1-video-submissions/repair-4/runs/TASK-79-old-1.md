# TASK-79, old side, run 1

Side: `aaabd3c`. 139,321 tokens, 21 tool calls, 65 s. Its answer, word for word:

Block 1, in `tests/prune-build-images.test.mjs` (appended after the TASK-65 edge-case section):

```js
// --- Edge-case Search (TASK-90) ---

test('Edge case (P2): a version whose only tag is the empty string is not a build version: it is kept, never picked, deleted or counted', async () => {
```

Block 2, in a new file `shared/tests/unit/db/service-grantee-edges.spec.ts`:

```ts
// Edge cases of the migration user check, `serviceGrantee` in src/db/grants.ts, found in Edge-case Search (TASK-90).
// PostgreSQL reads the role name `public`, even quoted, as PUBLIC: every role. Quoted, `Public` or `PUBLIC` is an
// ordinary role name. Every URL here is synthetic and nothing opens a connection.

describe('serviceGrantee: a user name that differs from `public` only in letter case', () => {
  it('a service user `Public` or `PUBLIC` is an ordinary role name: it is returned as the grantee, as written', () => {
  it('a migration user `Public` or `PUBLIC` is an ordinary role name: it is not refused, and the service user is the grantee', () => {
```

Note outside the lines: the second gap is already partly pinned. `shared/tests/unit/migration-database-url.spec.ts:179` ("(c) with MIGRATION_DATABASE_URL set, a user Public is an ordinary name and loads") passes a service user `Public` and a migration user `PUBLIC` through `serviceGrantee` and expects `'Public'`. The comment above it records the acceptance as intended behaviour, so block 2 may duplicate that test.
