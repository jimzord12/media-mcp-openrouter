# TASK-79, old side, run 2

Side: `aaabd3c`. 124,021 tokens, 20 tool calls, 47 s. Its answer, word for word:

Block 1, appended to `tests/prune-build-images.test.mjs` (after the existing `// --- Edge-case Search (TASK-65) ---` section, in that file's `test(...)` form, no `describe`):

```js
// --- Edge-case Search (TASK-90) ---

test('Edge case (P2): a version whose only tag is the empty string is not a build version, alone or beside a build tag', async () => {
test('Edge case (P2, P7): an old version with an empty tag beyond the newest five is kept: never deleted, and not counted as found, kept or young', async () => {
```

Block 2, a new file `shared/tests/unit/db/grants.spec.ts` (no test file exists under `shared/tests/unit/db/` yet; the file-head comment follows the other `shared/` specs):

```ts
// Edge-case Search (TASK-90): the user check of `serviceGrantee` (shared/src/db/grants.ts) refuses only the exact
// name `public`. A name that differs from it only in letter case is an ordinary role name. Every URL here is
// synthetic and nothing opens a connection.

describe('a user name that differs from public only in letter case, on a config not made by the loader', () => {
  it.each(['Public', 'PUBLIC', 'pUbLiC'])('a service user %s is accepted and returned as given, not refused and not lowercased', (user) => {
  it.each(['Public', 'PUBLIC', 'pUbLiC'])('a migration user %s is accepted: the service user is returned', (user) => {
  it('a migration user Public and a service user public: still config_invalid naming only DATABASE_URL', () => {
});
```
