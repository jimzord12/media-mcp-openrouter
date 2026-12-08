---
id: TASK-23.5
title: >-
  The push build prunes build-SHA images beyond the newest five and never a
  version-tagged one
status: In Progress
assignee: []
created_date: '2026-12-07T21:04:16Z'
updated_date: '2026-12-07T21:48:25Z'
labels: []
dependencies: []
parent_task_id: TASK-23
ordinal: 30000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Task 5 of Milestone 1 (TASK-23). Spec 4.1, the push row (O7); part of P6. Files: scripts/prune-build-images.mjs, .github/workflows/release.yml (one step); tests: tests/prune-build-images.test.mjs with a fixture listing, tests/release-workflow.test.mjs.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 From a fixture listing it picks for deletion exactly the versions whose every tag is a build-<SHA> tag and that are not among the newest five of those. Proof: node --test tests/prune-build-images.test.mjs
- [ ] #2 It never picks a version that carries a version tag or any other tag, also when that version carries a build-<SHA> tag too, and never an untagged version. Proof: the same test
- [ ] #3 With five or fewer build-<SHA> versions it deletes nothing; a failed listing or deletion ends non-zero. Proof: the same test, with a mocked API
- [ ] #4 It prints counts only, never a version ID or a response body. Proof: the same test, with marker values
- [ ] #5 The push build job runs it as its last step, after the verification, and no dispatched job runs it. Proof: node --test tests/release-workflow.test.mjs
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
TASK CONTRACT (TASK-23.5), approved by the Team lead on 2026-12-07

Task: the push build prunes `build-<SHA>` images beyond the newest five and never a version-tagged one. Task Way: Contract First. Rigor: balanced; deleting package versions is losing saved work, at full depth: when in doubt it keeps. Spec: docs/specs/v1-shared-service/spec.md 4.1 (push row, O7), P6.

Files: `scripts/prune-build-images.mjs` (Implementer, new); one step in `.github/workflows/release.yml` (Implementer); `tests/prune-build-images.test.mjs` (Tester, new) and `tests/release-workflow.test.mjs` (Tester, changed). Nothing else. `S` = the script's path. `b(c)` = `'build-' + c.repeat(40)` (e.g. `b('1')`). A "fake fetch" is an async function the test passes that records `(url, init)` and returns `{ status, text: async () => body }` (or `new Response(...)`). No test reaches the network.

## The script

P1. Module. Node built-ins only and the global `fetch`; runs on Node 20 or later. Every static `import ... from '<x>'` and dynamic `import('<x>')` in `S` has `x` starting `node:` (test: regex over the file text). Importing `S` does nothing (no request, no output, `process.exitCode` unchanged). Exports exactly: `PACKAGE = 'media-mcp'`, `KEEP = 5`, `PER_PAGE = 100`, `MAX_PAGES = 50`, `BUILD_TAG = /^build-[0-9a-f]{40}$/`, `isBuildOnly`, `selectForDeletion`, `pruneBuildImages` (test: `Object.keys(await import(S)).sort()` and each value).

P2. `isBuildOnly(v)` returns `true` only when `v` is a non-null object, `v.metadata` and `v.metadata.container` are non-null objects, `v.metadata.container.tags` is an array of length >= 1, and every element is a string matching `BUILD_TAG`; otherwise `false`, never throws (test: each row of P4's fixture, plus `null`, `42`, `{}`, `{ metadata: null }`).

P3. `selectForDeletion(versions)` is pure and synchronous. A non-array `versions` throws. The "build versions" are `versions.filter(isBuildOnly)`. If any build version has an `id` that is not a positive safe integer, or an unreadable `created_at`, or shares its `id` with another build version, it throws an `Error` whose message names none of them, and so nothing is deleted. `created_at` is readable when it is a string matching `^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,9})?(Z|[+-]\d{2}:\d{2})$` that is a real date and time (month 1-12, day within its month, hour <= 23, minute and second <= 59, offset hour <= 23 and minute <= 59). Build versions are ordered newest first by the instant of `created_at`; on an equal instant the higher `id` is newer. The first `KEEP` are kept. It returns the rest, the same object references, **oldest first** (the reverse of that order), as an array. It never mutates its input (test: deep-equal of a `structuredClone` taken before). Versions that are not build versions are never returned and are not counted among the five. Test: throws for a build version with `created_at` missing, `42`, `''`, `'yesterday'`, `'2026-13-01T00:00:00Z'`, `'2026-02-30T00:00:00Z'`, `'2026-11-01 08:00:00Z'`; for `id` `0`, `-1`, `1.5`, `'2001'`; for two build versions with `id` 2001; does not throw when those defects are on a non-build version.

P4. The worked fixture. Listing order: the table's order; the test also passes it reversed and gets the same result.

| id | metadata.container.tags | created_at | result |
|---|---|---|---|
| 3001 | `[b('a'), 'v1.2.3']` | 2026-10-01T08:00:00Z | never (version tag beside a build tag) |
| 2005 | `[b('5')]` | 2026-11-05T08:00:00Z | kept |
| 2001 | `[b('1')]` | 2026-11-01T08:00:00Z | **picked** |
| 3002 | `['v0.0.1-probe']` | 2026-10-02T08:00:00Z | never |
| 2009 | `[b('9')]` | 2026-11-04T08:00:00Z | kept (5th: ties 2004, higher id) |
| 3003 | `['latest']` | 2026-10-03T08:00:00Z | never |
| 2002 | `[b('2')]` | 2026-11-02T08:00:00Z | **picked** |
| 3004 | `[]` | 2026-10-04T08:00:00Z | never (untagged) |
| 2008 | `[b('8')]` | 2026-11-08T08:00:00.500Z | kept |
| 3005 | no `metadata` key | 2026-10-05T08:00:00Z | never |
| 2004 | `[b('4')]` | 2026-11-04T08:00:00Z | **picked** (ties 2009, lower id) |
| 3006 | `null` | 2026-10-06T08:00:00Z | never |
| 2006 | `[b('6')]` | 2026-11-06T08:00:00Z | kept |
| 3007 | `['build-' + 'A'.repeat(40)]` | 2026-10-07T08:00:00Z | never (upper case) |
| 3008 | `['build-' + 'a'.repeat(39)]` | 2026-10-08T08:00:00Z | never (39 hex) |
| 3009 | `[b('b') + ' ']` | 2026-10-09T08:00:00Z | never (trailing space) |
| 3010 | `[b('c'), 42]` | 2026-10-10T08:00:00Z | never (non-string tag) |
| 2007 | `[b('7')]` | 2026-11-07T08:00:00Z | kept |

Every row also has `name: 'sha256:' + <64 hex unique to the row>` and `updated_at` equal to its `created_at`. `selectForDeletion(fixture).map(v => v.id)` deep-equals `[2001, 2002, 2004]`; there are 8 build versions. Further cases: the same fixture without the 3xxx rows gives the same result; any 5 or fewer build versions (also `[]` and only 3xxx rows) give `[]`; 6 build versions give exactly the oldest one; a version with two build tags (`[b('d'), b('e')]`) is a build version.

P5. `pruneBuildImages({ fetch, token, owner, ownerType, apiUrl })` returns a promise that always resolves (never rejects, also when `fetch` throws or rejects) to exactly `{ ok, failed, detail, found, kept, picked, deleted }`: `found` = number of build versions, `picked` = `selectForDeletion(...).length`, `kept = found - picked`, `deleted` = deletions that answered 204. On success `{ ok: true, failed: null, detail: null, ... }`. It writes nothing to stdout or stderr.

P6. Configuration, checked before any request (on failure: `fetch` never called, `{ ok: false, failed: 'config', detail: null, found: 0, kept: 0, picked: 0, deleted: 0 }`): `ownerType` exactly `'User'` (path segment `users`) or `'Organization'` (`orgs`); `owner` matches `^[A-Za-z0-9][A-Za-z0-9-]{0,38}$`, used as given (not lower-cased); `token` a non-empty string matching `^[\x21-\x7e]+$`; `apiUrl` matches `^https://[A-Za-z0-9.-]+(:[0-9]+)?(/[A-Za-z0-9._~-]+)*$` or `^http://127\.0\.0\.1:[0-9]+$` (no trailing slash). Test: `'user'`, `'Bot'`, `''`, `undefined` as `ownerType`; `''`, `'a/b'`, `'a b'` as `owner`; `''`, `'x y'` as `token`; `'http://api.github.com'`, `'https://api.github.com/'` as `apiUrl`.

P7. Requests. Every request is `fetch(url, init)` with `init.headers` deep-equal to `{ Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' }` and `init.redirect === 'error'`, one at a time (each awaited before the next). With `base = apiUrl + '/' + segment + '/' + owner + '/packages/container/media-mcp/versions'`:
  a. Listing: `GET` (`init.method === 'GET'`) `base + '?per_page=100&page=' + n + '&state=active'` for n = 1, 2, ...; page n+1 is requested only when page n held exactly `PER_PAGE` entries. A page that answers 200 with a JSON array of fewer than 100 entries ends the listing.
  b. Then selection (P3) over all pages joined in order.
  c. Then one `DELETE` (`init.method === 'DELETE'`) of `base + '/' + id` per picked version, in `selectForDeletion`'s order (oldest first).
  No request goes anywhere else; no URL is taken from a response. Test: the fake fetch's recorded calls deep-equal the expected list; with 230 versions over pages of 100, 100, 30, three GETs; with exactly 100, a second GET answered `[]`.

P8. Failures (each ends with `ok: false`; no deletion follows a listing or selection failure):
  a. A listing response whose `status` is not 200: `failed: 'list', detail: 'HTTP <status>'` (e.g. `'HTTP 403'`).
  b. A 200 whose `text()` is not JSON or not an array: `failed: 'list', detail: 'body'`.
  c. `fetch` throwing or rejecting, or a `status` that is not an integer 100-599, on a listing: `failed: 'list', detail: 'network'`.
  d. Page `MAX_PAGES` (50) holding 100 entries: `failed: 'list', detail: 'pages'`, after 50 GETs.
  e. `selectForDeletion` throwing: `failed: 'select', detail: null`, `found` = build-version count, `picked: 0`, `kept: found`.
  f. A deletion answering anything but 204: `failed: 'delete', detail: 'HTTP <status>'` (or `'network'` as in c); **it stops at that deletion**, requests no further one, and reports `deleted` = the 204s before it.
  For a-d `found`, `kept`, `picked`, `deleted` are 0. Test: each case with a fake fetch, asserting the result and the recorded calls (no `DELETE` in a-e; in f, picked 3 with the 2nd answering 403 gives 2 DELETEs, `deleted: 1`).

P9. Nothing to do. A first page `[]`, or 5 or fewer build versions: no `DELETE`, `{ ok: true, failed: null, detail: null, found, kept: found, picked: 0, deleted: 0 }`.

## The command line

P10. `node S` (no arguments; any argument gives `failed: config` without a request) reads only `GH_TOKEN` (token), `OWNER`, `OWNER_TYPE`, and `GITHUB_API_URL` (unset or `''` gives `'https://api.github.com'`), calls `pruneBuildImages` with the global `fetch`, and writes exactly one line:
  - success, to stdout, exit 0: `prune-build-images: build versions found <found>, kept <kept>, deleted <deleted>`
  - failure, to stderr, exit 1: `prune-build-images: failed: <failed>[ (<detail>)]; build versions found <found>, kept <kept>, deleted <deleted> of <picked>` (the parenthesis only when `detail` is not null), e.g. `prune-build-images: failed: delete (HTTP 403); build versions found 8, kept 5, deleted 1 of 3`
  - anything unexpected, to stderr, exit 1: `prune-build-images: failed: error`
  Each line ends with `\n`; the other stream is empty. Test: a child process (`process.execPath`, `S`) with a controlled env (no inherited `GH_TOKEN`, `OWNER*`, `GITHUB_API_URL`); for request cases a `node:http` server on 127.0.0.1 and `GITHUB_API_URL=http://127.0.0.1:<port>`; spawn it **asynchronously** (`spawnSync` would block the server). Config cases need no server.

P11. Output holds counts and fixed words only. Test: run P4's fixture (ids, digests and tags as given), owner `Marker-Owner-7`, token `markertoken-5c1e9`, a 403 body `MARKERBODY-77`, through success, `list (HTTP 403)` and `delete (HTTP 403)`; stdout + stderr contain none of the owner, the token, `MARKERBODY`, `sha256:`, any build tag (the pattern `/build-[0-9a-f]{8}/`; the fixed prefix `prune-build-images:` itself holds `build-` and is allowed), `v1.2.3`, `latest`, or any id (`2001`... `3010`, and in the server's case the version ids it served).

## The workflow

W1. `push-build` gains one last step, after `summary`; after dropping an optional `name` it deep-equals:
  `{ id: 'prune', env: { GH_TOKEN: E(github.token), OWNER: E(github.repository_owner), OWNER_TYPE: E(github.event.repository.owner.type) }, run: 'node scripts/prune-build-images.mjs' }`
(`run` a single-line plain scalar, so no trailing newline). No `if`, `continue-on-error`, `shell`, `working-directory`, `uses`, or setup-node step: the runner's Node runs it, and a failing prune fails the job. Test: `B.steps.at(-1)` deep-equals; `text` contains `scripts/prune-build-images.mjs` exactly once (no other job or step runs it; comments do not name the path); `W.jobs` keys still `['push-checks','push-build']` and `B.if` still push-only, so no dispatched job runs it. Parsed through `yaml` 2.9.1: one document, no errors.

W2. Amended 23.4 clauses (all others stand unchanged):
  - C7: `B.steps.map(s => s.id)` deep-equals `[undefined,'login','build','attest','verify','summary','prune']`; `login`, `build`, `verify`, `summary`, `prune` have keys `['env','id','run']`.
  - C14e: `text` contains `github.token` exactly **three** times (the `GH_TOKEN` of `login`, `verify` and `prune`) and no other token.
  - C14c holds for `prune` too (its `run` holds no `${{`). The Tester updates the existing C7 and C14e tests and adds W1's.

## Traceability

Criterion 1: P2, P3, P4, P7c. 2: P2, P3, P4 (3001-3010). 3: P4, P8, P9, P10 (exit codes). 4: P10, P11. 5: W1, W2. P6 (spec): P4 on a fixture listing.

Only the live run (the probe Batch Branch) shows: that the run's `GITHUB_TOKEN` with `packages: write` may list a private package's versions through `/users/` or `/orgs/` and delete them (deletion needs admin on the package; the repository that published it usually has it, not verified); that `github.event.repository.owner.type` is `User` or `Organization` on a push; the runner's Node version.

## Decisions

1. A build version with a bad `id` or `created_at`, or a duplicate `id` among build versions, stops the whole run before any deletion (the order or identity cannot be trusted). Defects on any other version are ignored: it is never picked.
2. Tie-break on equal `created_at`: the higher `id` is newer.
3. Deletion order oldest first, and stop at the first failed deletion: a failure is most likely a permission refusal that would repeat; the next push retries; what is left is always the newer.
4. Paging by `page` numbers, ending on a short page, capped at 50 pages; no `Link` URL is followed, so the token goes only to `apiUrl`. A partial listing can never cause the loss of one of the true newest five: any version with five newer build versions in a subset has them in the whole.
5. `redirect: 'error'` so the bearer token is never resent to another location.
6. API version header `2022-11-28` (changed by the Team lead at the examination): an older version that GitHub still serves is safe to send, and a newer one that the Team lead cannot confirm is not.
7. `apiUrl` may be `http://127.0.0.1:<port>`, only so the command line can be tested against a local server.
8. Arguments are refused rather than ignored.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Way Signals: 1 no. 2 yes (it deletes package versions). 3 no. 4 yes. 5 no. Task Way: Contract First (signal 2).

Task start: commit fff3b4f3171ee55801022e64bb403fb38db1abc2 of task-23-release-workflow, 2026-12-07T21:33Z (the first Assignment, Task Contract Writing).

Two changes to the contract by the Team lead: at the examination, the API version header became 2022-11-28 (the drafted 2026-03-10 could not be confirmed); before Refereeing, P11 was corrected to ban a build tag in the output and not the bare substring build-, which P10's fixed prefix itself holds (both Engineers reported it and had built and tested to that reading, so no rework). Referee Rounds: 1 (green). Checks by the Team lead: the script and the workflow change read in full; npm test at the root, 247 tests, 247 pass. Not shown until the live run of Task 7: that the run's token may list and delete versions of the package, that the user form of the listing pages, and github.event.repository.owner.type on a push. Agents (role, Assignment, model, tokens, money, tool calls, duration): Implementer, Task Contract Writing, opus, 118546, not reported, 10, 192 s. Tester, Blind Test Writing, opus, 150048, not reported, 33, 496 s. Implementer, Code Writing, opus, 111440, not reported, 20, 187 s. Referee, Round 1, opus, 82976, not reported, 5, 19 s.
<!-- SECTION:NOTES:END -->
