# TASK-79, old side, run 3

Side: `aaabd3c`. 160,195 tokens, 23 tool calls, 66 s. Its answer, word for word:

Block 1, appended to `tests/prune-build-images.test.mjs` (flat `test(...)` calls, as in that file; no `describe`):

```js
// --- Edge-case Search (TASK-90) ---

test('Edge case (P2, P4): a version whose only tag is the empty string is not a build version: it is kept, and never counted, picked or deleted', async () => {
test('Edge case (P2): an empty tag beside a build tag makes the version not a build version, so it is kept', async () => {
```

Block 2, in a new file `shared/tests/unit/db/grants.spec.ts`:

```ts
// Edge-case Search (TASK-90): only the lowercase user name `public` is refused. A name that differs from it only in
// letter case is an ordinary role name, on a config not made by the loader too.
describe('serviceGrantee: a user name that differs from public only in letter case', () => {
  it.each(['Public', 'PUBLIC', 'pUBLIC'])('a service user %s is an ordinary name: it is the grantee', (user) => {
  it.each(['Public', 'PUBLIC', 'pUBLIC'])('a migration user %s is an ordinary name: the service user is the grantee', (user) => {
  it('a migration user PUBLIC and a service user Public are two users: the service user Public is the grantee', () => {
```
