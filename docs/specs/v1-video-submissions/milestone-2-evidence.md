# Milestone evidence: Milestone 2 of v1-video-submissions, Fake text video jobs, admitted safely (TASK-66)

Written by the Team lead in Prove, on 12 December 2026, for the code at `913cdac` plus the records commit that adds this file. Delivers, for text requests, section 4.2 of [the Approved Spec](spec.md) and section 4.3's `generate_video`: criteria V2, V3, V5 to V14, V16 and V22, with the text cases of V1 and V4 and the `openrouter` gate that the Milestone Map's review asks for. The Milestone Notes are [milestone-2-notes.md](milestone-2-notes.md).

## What changed

- **The table** (`shared/migrations/0006_video_jobs.sql`, `shared/src/db/schema.ts`): `video_jobs`, with the five states `reserved`, `submitted`, `submit_unknown`, `rejected`, `completed`, and checks that tie each column to the state.
- **The limits** (`shared/src/config.ts`): `GENERATION_LIMIT_PER_USER` (default 1) and `GENERATION_LIMIT_TOTAL` (default 5), checked at start.
- **The video job service** (`shared/src/videos/video-jobs.ts`, `fingerprint.ts`, `active-jobs.ts`): one read-committed transaction reserves a job (the user's row locked, then an advisory lock, the retry look-up, the key, the two counts, the insert). `start` reserves, reads the key, calls `submitVideo` once and writes the outcome through one guarded update. A request while the provider is `openrouter` is refused before any reservation.
- **The provider** (`shared/src/openrouter/client.ts`, `fake.ts`): `submitVideo`, with the fake's answers and the real client's placeholder, which sends nothing.
- **The key change** (`shared/src/openrouter/key-store.ts`): refused while the user has an active video job, by a query in the change's own transaction after its row lock.
- **The fixture completer** (`shared/src/videos/fixture-completer.ts`): on every reservation and job read, a fake job submitted 5 seconds ago is completed, and a fake job reserved more than 60 seconds ago is rejected as interrupted with its uploads released.
- **The tool** (`shared/src/videos/generate-tool.ts`, `video-job-reply.ts`, `shared/src/mcp/server.ts`, `shared/src/service.ts`): `generate_video`, the tenth tool, with the options reply, the audio warning and each state's reply. `createService` takes a clock and wires the catalog cache and the model policy.
- **Docs:** `shared/.env.example`, `docs/MODELS.md`, `docs/SETTINGS.md`.
- **Tests:** `shared` unit 981 → 1072; `shared` integration 231 → 450; root 2260 → 2260.
- **The Proof Walk:** `docs/specs/v1-video-submissions/proof-walk-milestone-2/` (`walk.mjs`, `output.txt`, `able-to-fail.txt`).

## Each acceptance criterion

All integration specs are in `shared/tests/integration/`.

| # | Proof | Result |
|---|---|---|
| V2 one per user and five in total hold under forced concurrency | `video-job-concurrency.spec.ts` (10 users give exactly 5 reserved, one user's 3 give exactly 1, no deadlock); Proof Walk V2 | Green. **With the two locks removed** (the row lock and the advisory lock of the reservation), run once in Task 66.2's check: 3 of 3 tests fail, with 10 reserved instead of 5, 3 instead of 1, and four `23505` errors on the identical calls |
| V3 the limits are configurable and checked at start | `shared/tests/unit/config-generation-limits.spec.ts`; Proof Walk V3 (the real entry `node src/main.ts` exits 1 on five bad settings and listens with 2 and 3) | Green |
| V5 a retry never sends again, in every state | `video-job-retry.spec.ts`, `shared/tests/unit/video-job-reply.spec.ts`; Proof Walk V5 (five states, no new submission, no row change) | Green |
| V6 a lost answer leaves `submit_unknown`, holding the slot | `video-job-submission.spec.ts`; Proof Walk V6 | Green |
| V7 a provider refusal leaves `rejected` and frees the slot | `video-job-submission.spec.ts`; Proof Walk V7 | Green |
| V8 a crash after the reservation leaves `reserved`, never resubmitted | `video-job-submission.spec.ts` (a throw from `submitVideo`, from the key read, and from the write after an accepted submission); Proof Walk V8 | Green |
| V9 missing duration or resolution reserves nothing and returns the options; a model with no resolutions is refused | `generate-video-confirmation.spec.ts`; Proof Walk V9 | Green |
| V10 the audio warning | `generate-video-audio.spec.ts`; Proof Walk V10 | Green |
| V11 a key change is refused while a job is active, allowed after a fake job's 5 s, and serializes with a reservation | `key-change-active-jobs.spec.ts`; Proof Walk V11 (both forced orders) | Green. **With the key change's row lock removed**, run once in Task 66.4's check: 2 failed, 25 passed. Order A: the change was fulfilled where a refusal is expected. Order B: "Barrier for 2 calls did not open within 10000 ms: 1 arrived at the hook and 0 waited on a lock" |
| V12 no stored key, no reservation | `video-job-reservation.spec.ts`, `generate-video-tool.spec.ts`; Proof Walk V12 | Green |
| V13 a fake job completes at 5 s; a fake reserved job is interrupted after 60 s; a real job is never moved | `fixture-completer.spec.ts`, `complete-fixture-jobs.spec.ts`, `video-job-active.spec.ts`; Proof Walk V13 | Green |
| V14 a fake job accepted before a restart completes after it | `service-restart.spec.ts`; Proof Walk V14 | Green |
| V16 a user sees only their own jobs | `video-job-reservation.spec.ts`; Proof Walk V16 | Green |
| V22 the restricted database user can write and read `video_jobs` | `video-job-restricted-role.spec.ts`; Proof Walk V22 (the real migration entry as the migration role, then a job accepted and completed as the service role) | Green |
| The text cases of V1 and V4, and the `openrouter` gate (Milestone Map, row 2) | `generate-video-tool.spec.ts`, `video-job-reservation.spec.ts`, `video-job-concurrency.spec.ts` | Green |

Each proof of the Proof Walk is shown able to fail: 36 breaks in a scratch copy, listed in `able-to-fail.txt`. Every one of the 14 criteria went FAIL on at least one break. Three breaks remove one of two layers and stay green, as the file explains; with both layers gone the criterion fails.

## Full verification

Run by the Team lead on `913cdac`, on Linux with Node 26 and pnpm 12.25.1.

| Command | Result |
|---|---|
| `shared/`: `pnpm run format` | 147 files, no fixes |
| `shared/`: `pnpm run lint` | Passed: 138 files, 112 rules, the 5 planted violations reported |
| `shared/`: `pnpm run typecheck` | Passed |
| `shared/`: `pnpm test` | 1072 of 1072 (28 files) |
| `shared/`: `TEST_DATABASE_URL=<the local test database's URL> pnpm run test:integration` | 450 of 450 (36 files) |
| root: `npm test` | 2260 pass, 0 fail |
| root: `node scripts/check-links.mjs` | 807 files, 1774 links, all resolve (run again with this file) |
| root: the Proof Walk, `TEST_DATABASE_URL=<...> node docs/specs/v1-video-submissions/proof-walk-milestone-2/walk.mjs` | Exit 0, 14 of 14 PASS |

**The test database:** `postgres:18@sha256:64c8b0d31e4ab6ea665e8426ea406a94bf52de3c05b3a4a8bf713704eefa9328`, started by hand with Docker. `SELECT version()`: `PostgreSQL 18.7 (Debian 18.7-1.pgdg13+5) on x86_64-pc-linux-gnu, compiled by gcc (Debian 14.2.0-19) 14.2.0, 64-bit`. The container was lost with a restart of the session's worker during Harden and made again from the same image; every result above is from the second container.

**Not run:** the image build and `pnpm run smoke:compose`, which a cloud session cannot run. Check 5's tool list in `shared/scripts/smoke-live.mjs` was changed to ten tools and is not exercised here.

## Edge cases

**Edge-case Search** (Edge-case Tester, at `037f0a0`): 27 single mutations through `shared/scripts/mutate.mjs`. Three survived: the per-user limit hard-coded to 1; the per-user count ignoring the user's `openrouter` jobs; the key store given the real clock instead of the service's. Five tests were added, which kill all three and pin two more cases: a failed write after an accepted submission leaves the job `reserved` and never resent, and a prompt the database cannot store. No failing case was found.

**The Reviewer's mutations** (Round 1, at `2d1e00b`): 48, of which 45 caught and 3 equivalent (the completer's provider filter on each of its two updates, which the shared active predicate already implies; the price confirmation's `missing.length > 0`, which `resolveVideoRequest` already implies).

**Left out on purpose:**

- The catalog cache's TTL, max-stale and clock as `createService` passes them: nothing observes them until `list_video_models` (Milestone 3).
- A revoked user through the tool: the reservation's refusal is tested at the service.
- That production wiring passes no test-only hook: checked by reading, since every `createKeyStore` and `createVideoJobService` call in `shared/src` is in `service.ts`.
- An empty value for a numeric setting, and a lone surrogate in a prompt.
- Load, image requests, the real `submitVideo`: outside this Milestone.

## Review

**Round 1: APPROVE.** 5 findings, 0 that must be fixed: 3 optional, 2 for information (the equivalent mutations above).

- **Optional 1, taken:** the fake that the service wires kept every submission for the life of the process, each with the user's decrypted OpenRouter key and the prompt. The live service runs with `MEDIA_PROVIDER=fake`. Fixed in `913cdac`: `selectOpenRouterClient` builds its fake with `record: false`; a fake a test builds still records. Two unit tests, each seen failing first.
- **Optional 2, taken:** TASK-66.1's three criteria boxes were unchecked. Checked in `a7ef3bc`.
- **Optional 3, taken:** a prompt containing U+0000 failed at the insert with the generic failure and an error log. Fixed in `913cdac`: the tool refuses it as an invalid request before the look-up. The edge-case test now expects the refusal, and was seen failing first.

**Both fixes in `913cdac` were made after the approval and no Reviewer has read them.** They are for the Manager to check in Examine: `git show 913cdac`.

The brief, word for word, with this session's local paths replaced by placeholders:

> You are a **Reviewer** of the JZ Software Factory in this repository. Your role file is `jz-software-factory/roles/reviewer.md`. Your profile's "Read first" list and its Method apply.
>
> ## Milestone Review, Round 1: Milestone 2 (TASK-66) of Release Batch v1-video-submissions
>
> **What is reviewed:** the whole change of Milestone 2, "Fake text video jobs, admitted safely": `git diff batch/v1-video-submissions...task-66-fake-text-video-jobs` (merge base 1ef13a1, head 2d1e00b), in the checkout `<checkout>`, which is on the Milestone's branch. Its commits are one for each of the six Tasks (TASK-66.1 to 66.6), then the edge-case tests, the Proof Walk and the tidying, with commits of records between them.
>
> **What it is reviewed against:**
>
> - The Approved Spec `docs/specs/v1-video-submissions/spec.md`: section 4.2 for text requests (settings, the job, its states, the fingerprint, steps 1 to 4, 6, 7 and 9, the key-revision lock, the fixture completer, the fake `submitVideo` and the real client's placeholder, code health), section 4.3's `generate_video` for text requests (its replies, the price confirmation, and `generate_video` in check 5's tool list), and the criteria V2, V3, V5 to V14, V16 and V22 of section 5.
> - The Milestone Map `docs/specs/v1-video-submissions/milestone-map.md`, row 2, and its review `milestone-map-review-round-1.md`: this Milestone's tests are also to cover the text cases of V1 and V4, and a request while the provider is `openrouter` refused before any reservation.
> - The Milestone's entry and acceptance criteria: `backlog task view 66 --plain`; each Task's entry (`backlog task view 66.1 --plain` to `66.6`) holds its Task Contract.
> - The Rigor Level, balanced: "What the Rigor Level means here" in `docs/project/project-choices.md`.
> - The project's rules: `AGENTS.md`, `docs/CONVENTIONS.md`, `docs/project/decision-rights.md`.
>
> **Outside this Milestone** (Milestone 3 or later, by the Milestone Map): image requests and uploads claimed by a job, the real `submitVideo` and any real OpenRouter call, `list_video_models`, status and download of a job.
>
> **Not possible in this session:** image builds and the Compose smoke test. No real OpenRouter or Northflank call is to be made, and no secret used.
>
> **Where things are:**
>
> - The Proof Walk: `docs/specs/v1-video-submissions/proof-walk-milestone-2/` (`walk.mjs`, `output.txt`, `able-to-fail.txt`). Its header gives the command.
> - The Milestone's notes: `docs/specs/v1-video-submissions/milestone-2-notes.md`.
> - Friction Reports written in this Milestone: the two files dated 2026-12-12 in `docs/machinery-friction-inbox/`.
> - Code far from the change that it depends on or affects: `shared/src/openrouter/catalog-cache.ts` and `shared/src/videos/capabilities.ts` (the catalog and `resolveVideoRequest`, from earlier work), `shared/src/settings/` (the key pages that call the key store), `shared/src/db/migrate.ts` and its grants (Milestone 1), `shared/scripts/smoke-live.mjs`.
>
> **Running things:** checks, each from `shared/`: `pnpm run format`, `pnpm run lint`, `pnpm run typecheck`, `pnpm test`, and `TEST_DATABASE_URL=postgres://media:media-local-dev@127.0.0.1:54330/media pnpm run test:integration` (a disposable local PostgreSQL 18 with a synthetic password, already running). At the root: `npm test`, `node scripts/check-links.mjs`. Mutation checks go through the mutation runner (`shared/scripts/mutate.mjs`) as your profile says, never in the project's files. You are the only agent in the checkout; leave it as you found it (`git status` clean), and drop any database a run of yours leaves behind.
>
> **Your folder for throwaway files:** `<scratch>/reviewer-TASK-66-round-1/`. Remove it before you report, or name what you left and why.
>
> **Earlier Rounds:** none. This is Round 1.
>
> The report follows your profile's format.

## Tasks

| Task | Task Way | Referee Rounds |
|---|---|---|
| TASK-66.1 Video jobs have a table | Contract First | 1 |
| TASK-66.2 A text request is reserved atomically against the limits | Contract First | 1 |
| TASK-66.3 A reserved job is submitted once to the fake provider | Contract First | 1 |
| TASK-66.4 A key change waits for the user's active jobs | Contract First | 1 |
| TASK-66.5 The fixture completer ends fake jobs | Contract First | 1 |
| TASK-66.6 `generate_video` accepts text requests through MCP | Contract First | 2 (Round 1: one Test Side failure, a test that compared the replies of two concurrent identical calls whole, which may differ in the job's state; about 1 run in 5 failed) |

Each Task's entry in the backlog holds its Task Contract, its Examination and its Task Check.

## Cost of each agent

The model is the profile's (opus for each). Money is not reported by the tool. One agent was started at a time.

| Role | For | Tokens | Tool calls | Duration | Brief |
|---|---|---|---|---|---|
| Implementer | TASK-66.1 contract | 73,818 | 27 | 200 s | 5.6 KB |
| Tester | TASK-66.1 blind tests | 98,004 | 39 | 265 s | 3.8 KB |
| Implementer | TASK-66.1 code | 45,594 | 27 | 124 s | 3.7 KB |
| Referee | TASK-66.1 Round 1 | 26,062 | 9 | 63 s | 2.2 KB |
| Implementer | TASK-66.2 contract | 91,806 | 23 | 240 s | 7.5 KB |
| Tester | TASK-66.2 blind tests | 136,740 | 61 | 494 s | 4.6 KB |
| Implementer | TASK-66.2 code | 74,272 | 38 | 186 s | about 4 KB |
| Referee | TASK-66.2 Round 1 | 29,460 | 12 | 75 s | about 2.5 KB |
| Implementer | TASK-66.3 contract | 103,327 | 24 | 249 s | about 7 KB |
| Tester | TASK-66.3 blind tests | 109,094 | 45 | 275 s | about 4 KB |
| Implementer | TASK-66.3 code | 65,533 | 31 | 170 s | about 4 KB |
| Referee | TASK-66.3 Round 1 | 28,623 | 7 | 70 s | about 2.5 KB |
| Implementer | TASK-66.4 contract | 88,894 | 22 | 219 s | about 7 KB |
| Tester | TASK-66.4 blind tests | 127,226 | 87 | 521 s | about 4 KB |
| Implementer | TASK-66.4 code | 59,784 | 43 | 254 s | about 4 KB |
| Referee | TASK-66.4 Round 1 | 33,143 | 12 | 89 s | about 2.5 KB |
| Implementer | TASK-66.5 contract | 125,528 | 26 | 274 s | about 7 KB |
| Tester | TASK-66.5 blind tests | 139,705 | 88 | 483 s | about 4 KB |
| Implementer | TASK-66.5 code | 76,711 | 54 | 329 s | about 4 KB |
| Referee | TASK-66.5 Round 1 | 33,505 | 10 | 139 s | 2.6 KB |
| Implementer | TASK-66.6 contract | 147,074 | 38 | 262 s | 8.3 KB |
| Tester | TASK-66.6 blind tests | 153,096 | 64 | 556 s | 4.3 KB |
| Implementer | TASK-66.6 code | 98,028 | 41 | 209 s | 4.4 KB |
| Referee | TASK-66.6 Round 1 | 36,157 | 13 | 163 s | 2.7 KB |
| Tester | TASK-66.6 Test Side fix | 42,876 | 13 | 54 s | 2.9 KB |
| Referee | TASK-66.6 Round 2 | 29,204 | 10 | 201 s | 2.6 KB |
| Edge-case Tester | Edge-case Search | 230,834 | 76 | 1,918 s | 4.6 KB |
| Edge-case Tester | Proof Walk Run, first start: stopped by a usage limit before it wrote a file | not reported | not reported | not reported | 5.9 KB |
| Edge-case Tester | Proof Walk Run | 329,921 | 196 | 1,529 s | 5.9 KB |
| Polisher | Milestone Tidying | 181,027 | 121 | 407 s | 4.6 KB |
| Reviewer | Review Round 1 | 227,669 | 52 | 2,730 s | 3.9 KB |
| Implementer | Review Fixes after Round 1 | 39,700 | 23 | 177 s | 4.4 KB |
| **Total** | 32 agents (31 reported) | **3,082,415** | **1,332** | **12,925 s** | |

The Team lead's own usage is not reported to it.

## What a test cannot show

- **That production wiring passes no test-only hook and no test answer to the fake** was read in `service.ts` and `provider.ts`, by the Team lead at each Task Check and by the Reviewer. No test asserts it.
- **The Proof Walk counts submissions through a copy of the service's wiring.** `createService` builds its own fake and hands none out, so for V2, V5 to V9, V11 and V12 the walk's `composedApp` repeats `service.ts`'s wiring with a fake of the walk's own. That copy can drift from `service.ts`. V3, V10, V13, V14, V16 and V22 use `createService` itself, or the real entries `node src/main.ts` and `node src/db/migrate.ts`.
- **V8 has no real crash.** A throw stands in for it, as the spec's own test does.
- **V2 and V11's forced interleavings run through the job service,** not over MCP: the tool's own look-up takes the same advisory lock, which would hide which lock did the work.
- **Each PostgreSQL fact a Task Contract leaned on** (the RESTRICT delete's `23001`, the lock waits visible in `pg_stat_activity`, read committed seeing the row the previous holder committed) was run by the Team lead on the test database before the contract was approved.
- **Live answers:** no OpenRouter or Northflank call was made and no secret was used. The provider is the fake; the database is a local PostgreSQL 18.7.

## Decisions the Team lead took

- **Six Tasks, all Contract First,** cut otherwise than the Milestone Map's estimate in three places, with the reasons in the Milestone Notes' "Options rejected". The Manager approved the cut.
- **The "no key" refusal through the tool ends with "Nothing was submitted."** (TASK-66.6's contract, changed at Examination), as the spec's Replies table has it.
- **Every database fact marked "to verify" in a Task Contract is run before approval,** after TASK-66.1's contract was approved with a wrong error code (the first Friction Report below).
- **Two concurrent identical calls are not asserted to get equal replies** (TASK-66.6, after Referee Round 1): one row and one submission are asserted. The second caller may see the job still `reserved`.
- **The three optional findings of the Review were taken,** as cheap and clearly right: one keeps users' keys out of a long-running process's memory, one is a record, one turns a generic failure into a refusal.
- **The service's fake records nothing by an option that defaults to recording,** so that the 44 places where a test builds a fake stay as they are.
- **The Polisher's doc changes were taken:** the two limits in `shared/.env.example`, and `docs/MODELS.md` and `docs/SETTINGS.md` saying what is now built.
- **After the usage limit,** the Proof Walk Run was started again from nothing with a new agent, since the stopped one had written no file.

## Friction Reports written

In `docs/machinery-friction-inbox/`, all dated 2026-12-12:

- `contract-approved-with-an-unverified-fact-about-the-database.md`
- `testers-write-a-whole-stand-in-to-show-their-tests-can-fail.md` (names the Watching report on tests against a stand-in)
- `mutation-runner-runs-both-projects-and-stops-at-the-first-failure.md`

Two slips of the Team lead's own Reviewer brief, found by the Reviewer and not a fault of the Machinery: its diff command named the local Batch Branch, which was stale in the checkout (the Reviewer diffed from `1ef13a1`), and it listed `pnpm run format`, which writes files, among a read-only role's checks.

## Still open

- **For Milestone 3:** images and claimed uploads, the real `submitVideo`, `list_video_models`, smoke checks 12 to 17. `settle` is where its transaction that also releases the uploads opens.
- **A branch that cannot run today:** in `video-jobs.ts`, `lookup`'s path for a provider other than the fake is behind the gate that refuses `openrouter`. Left for Milestone 3, which opens the gate.
- **`updatedAt` on a key change is the real clock,** not the injected one (`key-store.ts`, `change`). Older than this Milestone; nothing compares it with the injected clock.
- **`README.md` does not describe `generate_video`.** A user-facing section is more than a tidy-up; it fits with Milestone 3, when the tool takes images and a real provider.
- **U+0000 in other text inputs:** `request_id` is held to letters, digits, `_` and `-` by its schema, and `model`, `resolution` and `aspect_ratio` must match a catalog value before any insert. No test sends U+0000 in them.
- **`createService` accepts no provider client,** so a walk or test that counts submissions through the whole service must repeat its wiring. A test-only option would remove the copy; it is a change to production wiring, so it is left for the Manager to weigh.
- **Not run in this session:** the image build and the Compose smoke test.
