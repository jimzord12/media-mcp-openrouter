---
id: TASK-65.1
title: Build images are kept for at least 30 days
status: Done
assignee: []
created_date: '2026-12-11T19:52:07Z'
updated_date: '2026-12-11T22:22:01Z'
labels:
  - batch:v1-video-submissions
dependencies: []
parent_task_id: TASK-65
ordinal: 130000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Task 1 of Milestone 1 (TASK-65), spec section 4.1 (DRAFT-15) and section 6's created_at lookup (U6), which comes before the Contract is fixed. The prune deletes a build-<SHA> version only when it is beyond the newest five and its created_at is more than 30 days before the run's time; the output line gains the count young; the comments in release.yml and the script's header, and docs/DEPLOY.md (The service's image; Verify the Release Candidate's image), say so. Files: scripts/prune-build-images.mjs, .github/workflows/release.yml (comments only), docs/DEPLOY.md; tests in tests/prune-build-images.test.mjs, tests/deploy-runbook.test.mjs and a new root test file for the comment check.
Task Way: Contract First (the project's default).
Way Signals: 1 yes: selectForDeletion's signature, pruneBuildImages' result and the printed line change, and tests and the workflow log read them. 2 yes: the script deletes package versions. 3 yes: a non-finite run time must stop the run with a failure line. 4 yes, but 1 to 3 rule Test First out. 5 no.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 R1 (spec 5): beyond the newest five, a version more than 30 days old is picked; one exactly 30 days old or younger is not. Proof: tests/prune-build-images.test.mjs, selectForDeletion with a fixed run time on versions 31, exactly 30 and 29 days old; fails on the Batch Branch's commit
- [x] #2 R2 (spec 5): the newest five are never picked, however old. Proof: same file, seven versions a year old, only the two oldest picked
- [x] #3 R3 (spec 5): a version-tagged version is never picked nor counted, a bad listing or a non-finite run time deletes nothing, and the output line counts the young versions kept. Proof: same file: today's version-tag and bad-listing tests still pass, a NaN run time ends with no deletion call, the output-line test asserts the young count and no other new text
- [x] #4 R4 (spec 5): the runbook states the 30-day keep, what to do past it and the check of other open Batch Branches; the comments match the rule. Proof: tests/deploy-runbook.test.mjs (the 30-day sentence; the open-branch check with never by merging main alone); a root test that joins consecutive comment lines of release.yml and scripts/prune-build-images.mjs and finds no beyond the newest five without older than 30 days; fails on the Batch Branch's commit
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Task start: commit 01ef741 on task-65-release-path-holds, 2026-12-11T19:55:00Z.

Section 6's lookup (U6), before the Contract: read by the Manager via Supadata, 2026-12-11, from docs.github.com/en/rest/packages/packages (apiVersion 2022-11-28 page). The page gives no description of a package version's created_at and nothing says it changes on a re-tag or re-push; its example responses show "created_at": "2020-08-31T15:22:11Z", "updated_at": "2020-08-31T15:22:12Z" (ISO 8601 UTC, whole seconds); it says nothing about the listing's order. U6 stands (the Manager's decision 20). Two more facts from the page, recorded and changing nothing in this Task (the Manager confirmed, decisions 20 to 22): the users form of the listing documents no query parameters while the authenticated-user and org forms document page, per_page and state; and a public package's version with more than 5,000 downloads cannot be deleted. The script keeps the users and orgs forms, which GITHUB_TOKEN can call, reads every page and sorts by created_at itself; a delete that does not answer 204 still stops the run, as TASK-23.5's contract says.

The approved Task Contract (approved by the Team lead on 2026-12-11, as drafted; a non-finite run time fails through the select path, no new failure word):

TASK CONTRACT (TASK-65.1), draft for the Team lead's examination

Task: build images are kept for at least 30 days. Task Way: Contract First. Rigor: balanced; this script's deletions can delete what a Release needs, so they are at full depth: when in doubt it keeps. Spec: `docs/specs/v1-video-submissions/spec.md` 4.1 (`build-image-retention`, a Delta Spec), R1 to R4 (section 5), U6 (section 7: stands, the Manager's decision 20; `created_at` is the time the version was pushed).

Files: `scripts/prune-build-images.mjs` (Implementer); `.github/workflows/release.yml`, comments only (Implementer); `docs/DEPLOY.md`, "The service's image" and "Verify the Release Candidate's image" (Implementer); `tests/prune-build-images.test.mjs` (Tester, changed), `tests/deploy-runbook.test.mjs` (Tester, changed), `tests/build-image-retention-comments.test.mjs` (Tester, new). Nothing else.

This contract extends TASK-23.5's (its entry, `backlog/tasks/task-23.5 - ...md`, clauses P1 to P11, W1, W2). Clauses it changes are written out below in their new form and marked "(new form)". Clauses it only depends on are cited and get no new test: **TASK-23.5 P1** (the exact list of exports: unchanged, no new export), **P2** (`isBuildOnly`), **P6** (configuration and its failure matrix), **P7** (the requests, the listing's `/users/` and `/orgs/` forms with `per_page`, `page`, `state=active`, the deletion order), **P8a to P8d** and **P8f** (the listing and deletion failure matrices: a delete that does not answer 204 still stops the run, also for GitHub's 5,000-download refusal), **P11** (output holds counts and fixed words only), **W1** (the workflow names `scripts/prune-build-images.mjs` exactly once). New clauses are Q1 to Q9. `S` = the script's path, `b(c)` and "fake fetch" as in TASK-23.5. `KEEP = 5` stays.

Two fixed run times are used below:
- `T` = `Date.UTC(2026, 11, 11)` = `1796947200000` (2026-12-11T00:00:00.000Z). Then T − 31 days = 2026-11-10T00:00:00Z, T − 30 days = 2026-11-11T00:00:00Z, T − 29 days = 2026-11-12T00:00:00Z.
- `T0` = `Date.UTC(2027, 5, 1)` = `1811808000000` (2027-06-01T00:00:00.000Z): more than 30 days after every `created_at` in today's `tests/prune-build-images.test.mjs` (its latest is `2026-12-31T23:59:59Z`, + 30 days = 2027-01-30T23:59:59Z), so with `T0` every existing pick holds.

## The script

**Q1. The run's time and the age rule.**
- The run's time is `now`: a number of milliseconds since 1970-01-01T00:00:00Z, the unit of `Date.now()`.
- `now` is valid exactly when `typeof now === 'number' && Number.isFinite(now)`. "Not a finite number" covers `NaN`, `Infinity`, `-Infinity`, `undefined` (also a missing option), `null`, any string (also a numeric one such as `'1796947200000'`), a bigint, a `Date` object and any other object. Zero, negative and fractional finite numbers are valid.
- The run's instant `R` is `Math.floor(now)` milliseconds: a fraction of a millisecond is dropped, which moves the run's time earlier and so can only keep a version, never pick one.
- A build version's instant `I` is its `created_at` read exactly as TASK-23.5 P3 reads it (offset applied, to the nanosecond; today's `readInstant`, `[whole seconds, nanoseconds]`).
- A build version is **old** when `I < R − 2 592 000 000 ms` (30 × 86 400 s), compared exactly, with no rounding of either side (for example: with the cutoff `C = R − 2 592 000 000` as an integer number of ms, `Cs = Math.floor(C / 1000)`, `Cn = (C − 1000·Cs) · 1 000 000`, old when `s < Cs`, or `s === Cs && n < Cn`). Otherwise it is **young**. So: exactly 30 days before `R` is young; one nanosecond earlier is old; any `created_at` later than `R` is young.
- Only a build version beyond the newest five (P3's order) can be picked, and it is picked exactly when it is old. Being old never makes one of the newest five pickable (R2).
- The contract pins outcomes for `|now| ≤ 8.64e15` (the `Date` range); for a finite `now` beyond it, only that it does not throw for that reason.

**TASK-23.5 P3 (new form).** `selectForDeletion(versions, now)` (**changed: a second parameter `now`, Q1; the returned set is narrowed by age; a non-finite `now` throws**) is pure and synchronous. It throws an `Error` whose message names no version (no id, no tag, no digest), and so nothing is deleted, when any of these holds: `versions` is not an array; `now` is not a finite number (Q1), **also when `versions` holds no build version** (for example `selectForDeletion([], NaN)` throws); any build version has an `id` that is not a positive safe integer, or an unreadable `created_at`, or shares its `id` with another build version. The "build versions" are `versions.filter(isBuildOnly)`. `created_at` is readable when it is a string matching `^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,9})?(Z|[+-]\d{2}:\d{2})$` that is a real date and time (month 1-12, day within its month, hour <= 23, minute and second <= 59, offset hour <= 23 and minute <= 59). Build versions are ordered newest first by the instant of `created_at`; on an equal instant the higher `id` is newer. The first `KEEP` are kept. Of the rest (the build versions **beyond the newest five**), **it returns those that are old by Q1**, the same object references, **oldest first**, as an array (since every old one is earlier than every young one, this is the oldest-first order of P3 with the young ones left out). It never mutates its input. Versions that are not build versions are never returned and are not counted among the five. The order of the throw checks among themselves is not pinned: each throws.

**TASK-23.5 P4 (new form).** P4's worked fixture and every further case of P4 hold as written, with `now = T0` passed to every `selectForDeletion` call: with `T0` every row is old, so the result stays `[2001, 2002, 2004]` and the further cases are unchanged.

**TASK-23.5 P5 (new form).** `pruneBuildImages({ fetch, token, owner, ownerType, apiUrl, now })` (**changed: the option `now`, Q1, read once**) returns a promise that always resolves (never rejects, also when `fetch` throws or rejects) to exactly `{ ok, failed, detail, found, kept, young, picked, deleted }` (**changed: the key `young`, Q2**): `found` = number of build versions, `picked` = `selectForDeletion(versions, now).length`, `kept = found - picked` (so `kept` **includes** the young ones and `found = kept + picked` always holds), `young` as Q2 says, `deleted` = deletions that answered 204. On success `{ ok: true, failed: null, detail: null, ... }`. It writes nothing to stdout or stderr. It does not read the clock itself: a missing `now` is not a finite number (Q1) and so fails as P8e says.

**Q2. The count `young`.** `young` is the number of build versions beyond the newest five that were kept because they are young (Q1): when `selectForDeletion` returned, `young = Math.max(found − KEEP, 0) − picked`; on every result where it did not return (`failed` is `config`, `list`, `select` or `error`), `young = 0`. `young` is never negative and `young <= kept`. A version that is not a build version is never counted in it. `selectForDeletion`'s return shape does not change (an array of the picked versions): the caller derives `young` from `found` and `picked`. No new export: TASK-23.5 P1's list stands.

**TASK-23.5 P8e and P8's closing sentence (new form).**
  e. `selectForDeletion` throwing, for any reason P3 (new form) names, **including a `now` that is not a finite number**: `{ ok: false, failed: 'select', detail: null, found: <build-version count>, kept: found, young: 0, picked: 0, deleted: 0 }`. The listing is still requested first (P7a, as many GETs as P7 says), and no `DELETE` follows. A listing failure (P8a to P8d) comes before it: with a bad `now` and a failing listing the result is the listing's failure.
  For a-d `found`, `kept`, `young`, `picked`, `deleted` are 0. (In f, `young` is as Q2 says, from the selection that returned.)

**TASK-23.5 P9 (new form).** Nothing to delete. When `selectForDeletion` returns `[]` (a first page `[]`; 5 or fewer build versions; or every build version beyond the newest five is young): no `DELETE`, `{ ok: true, failed: null, detail: null, found, kept: found, young, picked: 0, deleted: 0 }`, with `young` as Q2 says (0 in the first two cases).

## The command line

**TASK-23.5 P10 (new form).** `node S` (no arguments; any argument gives `failed: config` without a request) reads only `GH_TOKEN` (token), `OWNER`, `OWNER_TYPE`, and `GITHUB_API_URL` (unset or `''` gives `'https://api.github.com'`), and the run's time as Q3 says, calls `pruneBuildImages` with the global `fetch` and that `now`, and writes exactly one line (**changed: `, young <young>` after `kept <kept>` in both forms; no other new text**):
  - success, to stdout, exit 0:
    `prune-build-images: build versions found <found>, kept <kept>, young <young>, deleted <deleted>`
  - failure, to stderr, exit 1:
    `prune-build-images: failed: <failed>[ (<detail>)]; build versions found <found>, kept <kept>, young <young>, deleted <deleted> of <picked>`
    (the parenthesis only when `detail` is not null), e.g. `prune-build-images: failed: delete (HTTP 403); build versions found 8, kept 5, young 0, deleted 1 of 3`
  - anything unexpected, to stderr, exit 1, unchanged: `prune-build-images: failed: error`
  Each line ends with `\n`; the other stream is empty. Tests as P10 said: a child process with a controlled env; request cases against a `node:http` server on 127.0.0.1 with `GITHUB_API_URL=http://127.0.0.1:<port>`, spawned asynchronously.

**Q3. The clock, read once.** When `S` runs as a command, it reads the run's time by calling the global `Date.now()` once, before the first request, and passes the returned value unchanged as `now`: it does not check, round or replace it (a `NaN` from the clock gives P8e's `select` failure). No environment variable, argument or file sets the time. Importing `S` still reads nothing and does nothing (TASK-23.5 P1). Test: a child process started with `--import <preload>`, where the preload sets `Date.now = () => <value>` (shown on Node v26.15.0 to leave `fetch` to a local server working, also with `NaN`); Q4's C10 and C11.

## The cases (R1, R2, R3)

**Q4.** Fixtures. Every build version below is `{ id, name: 'sha256:' + <64 hex unique to it>, created_at, updated_at: created_at, metadata: { package_type: 'container', container: { tags: [<one build-<40 hex> tag unique to it>] } } }` (today's `buildVersion` helper builds this shape).

`R1` = eight build versions:

| id | created_at | with `now = T` |
|---|---|---|
| 101 | 2026-11-10T00:00:00Z | 31 days: **picked** |
| 102 | 2026-11-11T00:00:00Z | exactly 30 days: young, kept |
| 103 | 2026-11-12T00:00:00Z | 29 days: young, kept |
| 104 | 2026-12-01T00:00:00Z | newest five |
| 105 | 2026-12-02T00:00:00Z | newest five |
| 106 | 2026-12-03T00:00:00Z | newest five |
| 107 | 2026-12-04T00:00:00Z | newest five |
| 108 | 2026-12-05T00:00:00Z | newest five |

Cases (each `selectForDeletion` case also passes with the listing reversed):

| # | Criterion | Input | Outcome |
|---|---|---|---|
| C1 | R1 | `selectForDeletion(R1, T)` | ids `[101]`. Today's code gives `[101, 102, 103]` |
| C2 | R1, R3 | `pruneBuildImages`, one page `R1`, `now: T` | `{ ok: true, failed: null, detail: null, found: 8, kept: 7, young: 2, picked: 1, deleted: 1 }`; calls `GET` page 1, then `DELETE .../101` only |
| C3 | R1 (Q1 boundary) | `R1` with 102's `created_at` `2026-11-10T23:59:59.999999999Z` (one nanosecond older than 30 days), `now: T` | ids `[101, 102]` |
| C4 | R1 (Q1 fraction) | `selectForDeletion(R1, T + 0.999)`; then `selectForDeletion(R1, T + 1)` | `[101]` (the fraction is dropped, 102 stays exactly 30 days old); then `[101, 102]` (102 is 30 days and 1 ms old) |
| C5 | R2 | seven build versions, ids 701 to 707, `created_at` `2025-12-01T00:00:00Z` to `2025-12-07T00:00:00Z` (one a day, 701 oldest), `now: T` | `selectForDeletion`: `[701, 702]`. `pruneBuildImages`: `found: 7, kept: 5, young: 0, picked: 2, deleted: 2`, `DELETE`s of 701 then 702 |
| C6 | R3 (later than the run's time) | seven build versions, ids 801 to 807, `created_at` `2026-12-12T00:00:00Z` to `2026-12-18T00:00:00Z` (801 oldest), `now: T` | `selectForDeletion`: `[]`. `pruneBuildImages`: `{ ok: true, failed: null, detail: null, found: 7, kept: 7, young: 2, picked: 0, deleted: 0 }`, one `GET`, no `DELETE` |
| C7 | R3 (version-tagged) | `R1` plus id 901 tags `[b('a'), 'v1.2.3']` and id 902 tags `['v1.0.0']`, both `created_at` `2025-01-01T00:00:00Z`, `now: T` | as C1 and C2 exactly (found 8, young 2); 901 and 902 never returned, never deleted |
| C8 | R3 (non-finite) | `selectForDeletion(R1, x)` for x = `NaN`, `Infinity`, `-Infinity`, `undefined`, `'1796947200000'`, `new Date(T)`; and `selectForDeletion([], NaN)` | each throws an `Error` whose message holds none of `101` to `108` |
| C9 | R3 (non-finite) | `pruneBuildImages`, one page `R1`, `now: NaN`; again with `now` left out | `{ ok: false, failed: 'select', detail: null, found: 8, kept: 8, young: 0, picked: 0, deleted: 0 }`; calls: one `GET`, no `DELETE` |
| C10 | R3 (the line) | `node S`, server serves `R1`, preload `Date.now = () => T` | stdout exactly `prune-build-images: build versions found 8, kept 7, young 2, deleted 1\n`, stderr empty, exit 0; server got `GET` page 1, `DELETE .../101` |
| C11 | R3 (the line) | `node S`, server serves `R1`, preload `Date.now = () => NaN` | stderr exactly `prune-build-images: failed: select; build versions found 8, kept 8, young 0, deleted 0 of 0\n`, stdout empty, exit 1; server got one `GET` |

"Today's version-tag and bad-listing tests still pass" (R3) is shown by Q9: those tests keep their expectations, with `now: T0` and `young: 0` added.

**Q9. Existing tests in `tests/prune-build-images.test.mjs` that change.** Only these changes; every expectation not named here stays.
- Every `selectForDeletion(x)` call becomes `selectForDeletion(x, T0)`, with its expectation unchanged (P3's throw tests, P3's ordering tests, P4's fixture cases, the edge-case test). The non-array test still throws.
- Every `pruneBuildImages` call gets `now: T0`: the `run()` helper adds it, and so do the direct calls (P5's reject test, and the `config` object inside P5's child script `quiet.mjs`, whose expected `[null, 'list', 'list', 'select', 'delete', 'list', 'config']` stays).
- `RESULT_KEYS` becomes `['deleted', 'detail', 'failed', 'found', 'kept', 'ok', 'picked', 'young']`.
- Every expected result object gains `young: 0`: `zeroFailure`, `NOTHING_TO_DO`, and the literal objects of P5, P8e, P8f and P9.
- Every expected printed line of P10 and P11 gains `, young 0` directly after `kept <n>`, including `CONFIG_LINE` (`prune-build-images: failed: config; build versions found 0, kept 0, young 0, deleted 0 of 0`); the success lines become e.g. `prune-build-images: build versions found 8, kept 5, young 0, deleted 3` and `prune-build-images: build versions found 0, kept 0, young 0, deleted 0`. `prune-build-images: failed: error` stays.
- P10 and P11's existing command-line tests keep the real clock (no preload): their fixtures' latest `created_at` is `2026-11-08T08:00:00.500Z`, so their expectations hold on any run after `2026-12-08T08:00:00.500Z`.
- Unchanged: P1 (the exports list and import doing nothing), P2, P6, P7, P8a to P8d (bar `young: 0` in their results), and `tests/release-workflow.test.mjs` entirely (W1, W2).
The new cases C1 to C11 go in this same file, as the spec's R1 to R3 name it.

## The comments (R4)

**Q5. The wording.** Each comment that states the prune rule says the versions it deletes are "beyond the newest five and older than 30 days" (or, in the script's function comments, "beyond the newest KEEP and older than 30 days"), the phrase written in that order, with nothing between "five"/"KEEP" and " and older than 30 days". No comment may name `scripts/prune-build-images.mjs` in `release.yml` (W1 pins one mention). Line breaks are the Implementer's; a phrase may be split across comment lines.
- `release.yml`, header comment (now lines 4-8), e.g.: "... and its attestation verified; then the build-<SHA> versions beyond the newest five and older than 30 days are deleted, never a version-tagged one. This chain deploys nothing and declares no Environment, so no push reaches production."
- `release.yml`, the `Prune old build images` step's comment (now lines 179-181), e.g.: "Keeps the package small: deletes the build-<SHA> versions beyond the newest five and older than 30 days, never a version-tagged one, and stops before any deletion if the listing or the run's time is in doubt. The runner's own Node runs it, and a failure fails the job."
- `scripts/prune-build-images.mjs`, its header comment (the comment lines from line 1), which must hold the full phrase "beyond the newest five and older than 30 days", e.g.: "Deletes the media-mcp package's build-<SHA> versions beyond the newest five and older than 30 days: the last step of release.yml's push build runs it. A version 30 days old or younger, or dated after the run's time, is kept; the run's time is read once from the runner's clock. A version with any other tag (a version tag, latest, none) is never deleted nor counted. Any doubt about the listing or the clock stops it before a deletion. It prints one line of counts and fixed words, never a value it read." (then the usage and the environment lines, as today).
- `scripts/prune-build-images.mjs`, the comments above `selectForDeletion` and `pruneBuildImages`, which today say "beyond the newest KEEP": "beyond the newest KEEP and older than 30 days", and the one above `selectForDeletion` names the throw for a `now` that is not a finite number.

**Q6. The comment check,** in the new file `tests/build-image-retention-comments.test.mjs` (its helpers are its own; no other file uses them, so nothing goes to `tests/support/`).
- **Comment line.** The text is split into lines on `/\r?\n/`. In `release.yml`, a comment line is a line whose first character that is not a space or a tab is `#`; its text is what follows that first `#`. In `S`, a comment line is a line whose first two characters that are not a space or a tab are `//`; its text is what follows that `//`.
- **Run and joined text.** A run is a maximal sequence of consecutive comment lines (a blank line, or any other line that is not a comment line, ends it; a line holding only `#` or `//` is a comment line with empty text). Its joined text is the texts of its lines joined with one space, every run of whitespace then collapsed to one space, and trimmed.
- **The rule.** In each joined text, matched case-insensitively, every occurrence of "beyond the newest five" or "beyond the newest KEEP" is directly followed by " and older than 30 days". A function of the file's text and its comment marker returns its problems (one per occurrence that breaks the rule; empty when clean).
- **Assertions on the real files.** For `release.yml` and for `S`: no problem. `release.yml`'s joined texts hold "beyond the newest five and older than 30 days" at least twice (the header and the step). `S`'s first run (the one that starts on line 1) holds it.
- **Shown able to fail** (each gives at least one problem): (a) each real file's text with every "older" replaced by "newer"; (b) the YAML text `# deletes the versions beyond the newest\n# five, never a version-tagged one\n` (a split phrase is found); (c) the YAML text `# beyond the newest five\nname: x\n# and older than 30 days\n` (a non-comment line ends the run); (d) the JS text `  // picks the build versions beyond the newest KEEP, oldest first\n`. And it does not fail on (e) the YAML text `# beyond the newest five and older\n#   than 30 days\n`, nor on (f) the YAML text `run: echo beyond the newest five\n` (not a comment).
- This check fails on the Batch Branch's commit, whose comments say "beyond the newest five are deleted" and "beyond the newest\n# five, never".

## The runbook (R4)

**Q7. The text,** in `docs/DEPLOY.md`, in the runbook's plain style, with only `<...>` placeholders and no real identifier (TASK-25.8's C4 check, `checkNoIdentifier`, must still pass, and so must every other check of `tests/deploy-runbook.test.mjs`).
- Under `### The service's image`, a new paragraph after its last one (the "Release Candidate's image" paragraph):

  > A `build-<SHA>` image is kept for at least 30 days after its build: the push build's last step deletes only the `build-<SHA>` versions beyond the newest five and older than 30 days. When a Release's deploy is more than 30 days after the Release Candidate's push run, the Release Engineer verifies the newest Release Candidate image again and uses that digest for the connection check.

- Under `### Verify the Release Candidate's image`, directly after its `**Who:**` line and before the paragraph "The connection check runs the Release Candidate's image ...":

  > Before the Release Candidate's image is verified, the Release Engineer checks the other open Batch Branches. Each Batch Branch's push build runs its own copy of `scripts/prune-build-images.mjs`, and a copy without the 30-day rule can delete this Release Candidate's image. The Release Engineer lists the open Batch Branches:
  >
  > ```sh
  > git ls-remote --heads origin 'batch/*'
  > ```
  >
  > and checks that each one's `scripts/prune-build-images.mjs` has the 30-day rule: its header comment says it deletes the versions "beyond the newest five and older than 30 days". A branch without the rule is a failing item, for the Manager. Until `main` has the fix, the fix is brought into that branch from the Batch Branch that holds it (the commit that added the 30-day rule), never by merging `main` alone: `main` does not have it yet, and the push of that merge would itself run the old prune. A push that brings the fix runs the fixed script. Once `main` has the fix, merging `main` is enough, and once no Batch Branch older than the fix remains, this check finds nothing.

  (Without the `>` quote markers; the code block is a fenced `sh` block whose one line is exactly `git ls-remote --heads origin 'batch/*'`.)

**Q8. The runbook check,** added to `tests/deploy-runbook.test.mjs` in its style: a function `checkRetention(text)` returning its problems, asserted `[]` on the runbook, and shown failing on broken copies. A section's text is its lines (the file's `section()` helper) joined with one space, whitespace runs collapsed to one space. It asserts:
- in `### The service's image`: the text holds "A `build-<SHA>` image is kept for at least 30 days after its build" and "When a Release's deploy is more than 30 days after the Release Candidate's push run, the Release Engineer verifies the newest Release Candidate image again and uses that digest for the connection check.";
- in `### Verify the Release Candidate's image`: a line whose trimmed text equals `git ls-remote --heads origin 'batch/*'`, and the text holds "checks that each one's `scripts/prune-build-images.mjs` has the 30-day rule", "A branch without the rule is a failing item, for the Manager.", "Until `main` has the fix", "never by merging `main` alone", "the push of that merge would itself run the old prune" and "Once `main` has the fix, merging `main` is enough".
- Broken copies, each giving at least one problem: "at least 30 days" changed to "at least 7 days"; "never by merging `main` alone" changed to "by merging `main`"; the `git ls-remote` line removed; and the `### The service's image` paragraph of Q7 removed from its section and appended at the end of the runbook (a sentence under another heading does not count).

## Traceability

| Criterion | Clauses |
|---|---|
| R1 | Q1, P3 (new form), Q4 C1 to C4 |
| R2 | Q1, P3 (new form), Q4 C5 |
| R3 | P3 (new form), P5 (new form), Q2, P8e (new form), P9 (new form), P10 (new form), Q3, Q4 C2 and C6 to C11, Q9 (the version-tag and bad-listing tests kept) |
| R4 | Q5, Q6 (comments); Q7, Q8 (runbook) |

## Decisions

1. `now` is in milliseconds (the unit of `Date.now()`), the second positional parameter of `selectForDeletion` and an option of `pruneBuildImages`, so a test fixes it and `main()` passes the clock straight through.
2. A non-finite `now` makes `selectForDeletion` throw, so it reaches `pruneBuildImages` through TASK-23.5 P8e's existing path: `failed: select`, no `DELETE`, the listing still read. No new failure word: R3 asks that the line gain only the `young` count, and the spec says the run stops "like a bad listing does today". The cost is one or more harmless GETs before the stop. Considered and not taken: a check before any request with a new word `time`.
3. A missing `now` is a failure, not a default to the clock inside `pruneBuildImages`: a library call never deletes without a time its caller gave.
4. A fraction of a millisecond is dropped (`Math.floor`): it moves the run's time earlier, so it can only keep. The comparison with the nanosecond `created_at` is exact.
5. `kept` keeps its meaning (not deleted) and includes the young ones; `young` is a part of it. `found = kept + picked` holds as before.
6. `young` is derived by `pruneBuildImages` from `found` and `picked` (`max(found − 5, 0) − picked`); `selectForDeletion` keeps its array return and the exports stay as P1 lists them: the smallest change.
7. `main()` reads the clock through `Date.now()` exactly, so a command-line test can fix it with an `--import` preload (no environment variable, which would be a setting).
8. The comment check also covers "beyond the newest KEEP", the script's function comments' form of the rule, and requires the age phrase directly after the count, not merely somewhere in the same comment.
9. The runbook's check of other branches names the script's header comment as the mark of the rule, which Q6 pins, so what the Release Engineer looks for is tested.
10. The new script cases go in `tests/prune-build-images.test.mjs`, as the spec's R1 to R3 name it; the comment check, a separable part reading two other files, gets its own file.

## Left out on purpose (balanced rigor)

- End-of-line YAML comments (`key: value # ...`) and JS block comments (`/* ... */`) are not read by Q6's check: neither file has one that states the rule.
- A finite `now` outside the `Date` range is not pinned beyond not throwing for that reason.
- No case combines a young count with a deletion failure (P8f): `young` comes from the same selection on that path.
- A `created_at` with an offset at the 30-day boundary: the instant is read as P3 reads it, already pinned.
- Whether `main()` reads the clock before or after it refuses an argument: no outcome differs.

Referee Rounds: 2. Round 1: one failure, Test Side (the Q6 (a) test required the phrase unbroken in a file's raw text, against Q5); the Tester reworked it. Round 2: green, joined work at 6460e17 (Implementer 0f6218c, Tester 075996b). Proofs run by the Team lead on the Task's commit: npm test at the root, 2253 tests, 2253 pass; node scripts/check-links.mjs, all resolve.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Done in pull request #111. The prune deletes a build image only when it is beyond the newest five and older than 30 days, and prints the count young; the workflow comments and the runbook state the rule. Proof: docs/specs/v1-video-submissions/milestone-1-evidence.md, criteria R1 to R4.
<!-- SECTION:FINAL_SUMMARY:END -->
