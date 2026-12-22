# Milestone evidence: Milestone 3 of v1-video-submissions, Image requests, the real provider, and the live checks (TASK-67)

Written by the Team lead in Prove, on 22 December 2026, for the code at `6d2a1e1` plus the records commit that adds this file. Delivers section 4.2 of [the Approved Spec](spec.md) for image requests and the real provider, section 4.3's `generate_video` with images, `list_video_models`, smoke checks 12 to 17 and the deploy's run summary, and section 4.4's runbook text for the video tools: criteria V1, V4, V15, V17, V18, V19 and V21. V20 is proven in Release. The Milestone Notes are [milestone-3-notes.md](milestone-3-notes.md).

**No request was sent to `openrouter.ai`, to Northflank or to a deployed service,** by the Team lead or by any agent it started. The spec's one real submission was made by the Manager before the Milestone ([real-submission.md](real-submission.md)). Every test of the real client uses a mocked `fetch`.

## What changed

- **A job's uploads** (`shared/src/videos/video-jobs.ts`, `fingerprint.ts`): the reservation claims each upload with the job's ID in its own transaction and stores each reference with its role. `start` reads each image back from storage before the key read and hands it to `submitVideo`. Every move out of `reserved` sets the state and releases the uploads as consumed in one transaction. The fingerprint holds the references, in order, when there are any.
- **The tool** (`shared/src/videos/generate-tool.ts`): `generate_video` takes up to 18 upload references. Each is inspected, and its recorded role decides its use. An upload refused as unavailable has the request ID looked up once more. A reference given twice is refused.
- **The real provider** (`shared/src/openrouter/client.ts`): `submitVideo` sends one `POST /videos` with the documented body, as a stream, with a 60-second timeout and no redirect followed. Seven statuses are refused, a valid 2xx is accepted, everything else is unknown. The provider gate of the job service is gone. The replies for `403` and `413` name each cause OpenRouter documents (`video-job-reply.ts`).
- **The fake** (`shared/src/openrouter/fake.ts`): refuses an image whose length is not the recorded one.
- **`createService`** (`shared/src/service.ts`): takes an optional `openRouter` client, which `main.ts` never passes (decision 35).
- **`list_video_models`** (`shared/src/videos/models-tool.ts`, `shared/src/mcp/server.ts`): the eleventh tool.
- **The live smoke script** (`shared/scripts/smoke-live.mjs`, `.github/workflows/release.yml`): checks 12 to 17 in `full` mode, request IDs with the run ID and the run attempt, and `SMOKE_RUN_ATTEMPT` at the three smoke steps.
- **The deploy summary** (`scripts/northflank-deploy.mjs`): 17 checks.
- **Docs:** `README.md`, `docs/DEPLOY.md`, `docs/MODELS.md`, `docs/SETTINGS.md`, `docs/CLAUDE-CLIENTS.md`.
- **Tests:** `shared` unit 1137 → 1219; `shared` integration 450 → 594; root 2260 → 2273.
- **The Proof Walk:** `docs/specs/v1-video-submissions/proof-walk-milestone-3/` (`walk.mjs`, `output.txt`, `able-to-fail.txt`). Milestone 2's walk now builds its services with `createService`.

## Each acceptance criterion

Integration specs are in `shared/tests/integration/`, unit specs in `shared/tests/unit/`.

| # | Proof | Result |
|---|---|---|
| V1 text, frames and references reach the fake with the right roles and bytes; unsupported requests are refused before any reservation | `generate-video-images.spec.ts` (one accepted request per input mode, asserting what the fake received; each refusal with no row, no fake call and the upload unclaimed), `video-job-uploads.spec.ts`, `fake-image-check.spec.ts`; Proof Walk V1 | Green |
| V4 concurrent identical requests converge on one job, with and without an image; a reused ID with other inputs is refused | `generate-video-concurrency.spec.ts` (five concurrent calls; the second call held before and after its read of the upload), `generate-video-images.spec.ts` ("Same request ID"); Proof Walk V4 | Green |
| V15 uploads are claimed in the reservation, read back, and released with the job's final state; an unreadable upload sends nothing | `video-job-uploads.spec.ts`, `video-job-upload-fault.spec.ts` (a fault between the state write and the release at each of steps 5, 6, 7 and the completer's `interrupted` leaves the job `reserved` with its uploads claimed), `video-job-upload-locks.spec.ts`; Proof Walk V15 | Green |
| V17 the real `submitVideo` sends exactly the documented request and maps each answer as section 4.2 says | `submit-video-real.spec.ts` (the request field by field; every status from 200 to 599; each failure; the unread body; no key or body in any outcome or error), `service-openrouter-submit.spec.ts` (the whole service under `openrouter` with a mocked `fetch`); Proof Walk V17 | Green |
| V18 `list_video_models` lists the offered models with their options and defaults, and refuses an unknown model | `list-video-models.spec.ts` (the fake catalog; the recorded catalog, 24 of 30 offered), `list-video-models-tool.spec.ts`; Proof Walk V18 | Green |
| V19 both tools are listed; smoke checks 12 to 17 pass locally and each fails when its behaviour breaks | `smoke-live-video.spec.ts`, `smoke-live.spec.ts`, `app.spec.ts`, root `tests/release-workflow.test.mjs`; Proof Walk V19 (the script as a child process, with the real 6-second wait, a re-run with another attempt, and the refusal without `SMOKE_RUN_ATTEMPT`) | Green |
| V21 a full deploy run's summary lists checks 1 to 17, and a failing check shows as failed | root `tests/northflank-deploy.test.mjs`; Proof Walk V21 (the real command `node scripts/northflank-deploy.mjs summary`, fed the walk's own smoke output). The Team lead ran the Tester's file against the unchanged script: 156 of 1432 failed | Green |
| V20 live, from the phone, a fake request is accepted and a retry returns the same job | **Not proven here: it is Release's.** This Milestone wrote the phone check's three steps and the smoke user's key sentence in `docs/DEPLOY.md`, asserted by root `tests/deploy-runbook.test.mjs` and shown by the Proof Walk's runbook section | Open, for Release |
| Also in the brief: the provider client option of `createService`; the gate opens and `lookup`'s path for another provider is tested; the `403` and `413` replies; `README.md` | `service-openrouter-client.spec.ts`; `video-job-reservation.spec.ts`, `video-job-submission.spec.ts`, `fixture-completer.spec.ts`, `generate-video-tool.spec.ts` (their `openrouter` cases); `video-job-reply.spec.ts`; root `tests/readme-video-tools.test.mjs` | Green |

Each proof of the Proof Walk is shown able to fail: 36 breaks in a scratch copy, listed in `able-to-fail.txt`. 35 turned their own criterion FAIL, the two money rules among them (a `409` read as refused; `settle` releasing the uploads in a transaction of its own). One stays green, as the file says: with the tool's first look-up ignored, its second look-up and the reservation's own still answer the retry.

## Full verification

Run by the Team lead on `6d2a1e1`, on Linux with Node 26.15.1 and pnpm 12.25.1.

| Command | Result |
|---|---|
| `shared/`: `pnpm run format` | 166 files, no fixes |
| `shared/`: `pnpm run lint` | Passed: 157 files, 112 rules, the 5 planted violations reported |
| `shared/`: `pnpm run typecheck` | Passed |
| `shared/`: `pnpm test` | 1219 of 1219 (34 files) |
| `shared/`: `TEST_DATABASE_URL=<the local test database's URL> pnpm run test:integration` | 594 of 594 (46 files) |
| root: `npm test` | 2273 pass, 0 fail |
| root: `node scripts/check-links.mjs` | all resolve (the count is in the pull request's last check, with this file) |
| root: the Proof Walk, `TEST_DATABASE_URL=<...> node docs/specs/v1-video-submissions/proof-walk-milestone-3/walk.mjs` | Exit 0, 8 of 8 PASS (V1, V4, V15, V17, V18, V19, V21, the runbook text); its output is identical to the committed `output.txt` |
| root: Milestone 2's walk, `TEST_DATABASE_URL=<...> node docs/specs/v1-video-submissions/proof-walk-milestone-2/walk.mjs` | Exit 0, 14 of 14 PASS |

**The test database:** `mirror.gcr.io/library/postgres:18@sha256:5bf055c7e002b432aea71501b03b09c53097f68e4456a87529efb48637fae579`, started by hand with Docker after Docker Hub refused the pull of `postgres:18`. `SELECT version()`: `PostgreSQL 18.7 (Debian 18.7-1.pgdg13+5) on x86_64-pc-linux-gnu, compiled by gcc (Debian 14.2.0-19) 14.2.0, 64-bit`.

**Not run:** the image build and `pnpm run smoke:compose`, which a cloud session cannot run; a smoke run against a deployed service.

## Edge cases

**Edge-case Search** (Edge-case Tester, at `12d34af`): 76 single mutations through `shared/scripts/mutate.mjs`. Fourteen stayed green and are now caught by added tests:

- in the real client: `425`, and every 4xx no test had named, read as refused; `201`, `206` and other 2xx not accepted; a 3xx other than `301` and `307` not read as a redirect; the provider job ID trimmed, or its length counted in code points;
- in the job service: every unknown cause but `timeout` settled as rejected;
- in the upload service: `claim` taking no row lock, `readClaimed` taking no share lock;
- in the tool: an unexposed `not_found` from `inspect` treated as an unavailable upload; any exposed `inspect` refusal looking the job up again; the audio flag lost after the second look-up;
- in the smoke script: the clock skip counted on any origin.

One survivor is equivalent: the smoke script's branch for an error that is not a check's failure, which no reply reaches. No failing case was found, so Harden Fixes did not run.

**The lock order** was recorded as not run when TASK-67.1's contract was approved. `video-job-upload-locks.spec.ts` now forces five interleavings on an upload's row (a claim against the cleanup; a claim against a `settle`; a `settle` against a reservation; the completer against a `settle`; the completer against a storage read), each opening only once the other side waits on a lock. None deadlocks.

**The Reviewer's mutations:** 43 distinct mutations (Round 1, at `4b9c5fd`), all 43 caught. One, `inspect` answering a claimed upload, stayed green against the spec files the Reviewer had named and was caught by the whole integration project.

**Left out on purpose:**

- `saveUpload` against a claim (the reverse lock order): it would need a reference named before it is issued.
- A provider job ID that holds U+0000: PostgreSQL cannot store it, so the write after acceptance would fail and the job stay `reserved`, never resent. The general case of that write failing is tested.
- The read-committed setting on `settle`, which matters only on a database whose default isolation was changed.
- V15's fault at step 6 in the Proof Walk: the key lock makes that step unreachable from outside. The integration test reaches it with a stub key store.
- Load, and rare races outside the paid-submission path.

## Review

**Round 1: APPROVE** (at `4b9c5fd`). 4 findings, 0 that must be fixed: 2 optional, 1 nit, 1 for information.

- **Optional 1, not taken as a fix, recorded as a limit:** one valid image request can need more memory than the instance the V1 specification proposes. The real client holds the images, each base64 string, the JSON string and its encoded copy at once; the Reviewer measured a peak of 174 MiB for 4 images of 4 MiB, 279 MiB for 9 and 461 MiB for 16. Only real mode builds that body, and the live service stays fake. A cap on a request's image bytes would be a rule the spec does not name (U5 says a lower limit is checked only if documented), and building the body in pieces is a change to the paid path that no Reviewer would read. It is in the Milestone Notes ("Left out on purpose") and under "Still open", for the release notes and DRAFT-8.
- **Optional 2, taken:** an unknown outcome left no trace of its cause, and a paid job's provider ID was lost when the write after an accepted submission failed. Fixed in `6d2a1e1`: the job service takes an optional logger, which `createService` passes; it logs the job's ID and the cause of an unknown outcome, before the settling write, and the job's ID and the provider's job ID when that write throws after an accepted submission. Six tests in `video-job-logging.spec.ts` and one assertion in `service-openrouter-submit.spec.ts`, each line compared whole; the four log-line cases and the service case were seen failing first.
- **Nit, taken:** the description of `generate_video` did not say what real mode does. Fixed in `6d2a1e1`: one sentence, "Otherwise an accepted request is sent to OpenRouter once and spends the user's credits, and its video cannot be retrieved yet." The listing case pins two of its phrases and was seen failing first.
- **For information:** under real mode the settings page's "try again after it finishes" misleads, since nothing ends a real job until DRAFT-8. Already in the Milestone Notes and in `docs/SETTINGS.md`; under "Still open".

**Both fixes in `6d2a1e1` were made after the approval and no Reviewer has read them.** They are for the Manager to check in Examine: `git show 6d2a1e1`. The Team lead read that diff, and ran the full verification above on it.

The brief, word for word, with this session's local paths replaced by the placeholders `<checkout>` and `<scratch>`:

> You are a **Reviewer** of the JZ Software Factory in this repository. Your role file is `jz-software-factory/roles/reviewer.md`. Your profile's "Read first" list and its Method apply.
>
> ## Milestone Review, Round 1: Milestone 3 (TASK-67) of Release Batch v1-video-submissions
>
> **What is reviewed:** the whole change of Milestone 3, "Image requests, the real provider, and the live checks": `git diff 8a49b39...4b9c5fd` (merge base 8a49b39, the Batch Branch `origin/batch/v1-video-submissions`; head 4b9c5fd), in the checkout `<checkout>`, which is on the Milestone's branch `task-67-images-real-provider`. Its commits are one for each of the seven Tasks (TASK-67.1 to 67.7), then the edge-case tests, the Proof Walk and the tidying, with commits of records between them.
>
> **What it is reviewed against:**
>
> - The Approved Spec `docs/specs/v1-video-submissions/spec.md`: section 4.2 (step 2's second look-up, steps 5 and 8 with images, the one-transaction rule after step 8, "The provider's `submitVideo`" for the fake's byte check and the real client), section 4.3 (`generate_video` with `images` and its replies, `list_video_models`, "Live smoke checks", "The deploy's run summary"), section 4.4's last runbook bullet (the smoke user's key sentence and the phone check), section 6 (the one real submission) and section 7 (U4, U5), and the criteria V1, V4, V15, V17, V18, V19 and V21 of section 5. V20 is proven in Release: this Milestone writes the phone-check text only.
> - The Milestone Map `docs/specs/v1-video-submissions/milestone-map.md`, row 3.
> - The Manager's decisions that bind this Milestone, in `docs/specs/v1-video-submissions/manager-decisions.md`: 33 (the one real submission was made by the Manager before the Milestone; `real-submission.md` holds it), 34 (the refusal replies for `403` and `413` are widened), 35 (`ServiceResources` gains an optional `openRouter`, which `main.ts` never passes; Milestone 2's Proof Walk uses it). The Milestone's brief, `milestone-3-brief.md` beside them, adds: the provider gate of the video job service goes with the real `submitVideo`, and `README.md` describes both tools.
> - The Milestone's entry and acceptance criteria: `backlog task view 67 --plain`; each Task's entry (`backlog task view 67.1 --plain` to `67.7`) holds its Task Contract, or for 67.6 and 67.7 its criteria, with its Examination and its Task Check.
> - The Rigor Level, balanced: "What the Rigor Level means here" in `docs/project/project-choices.md`.
> - The project's rules: `AGENTS.md`, `docs/CONVENTIONS.md`, `docs/project/decision-rights.md`.
>
> **Outside this Milestone** (later work, by the spec's section 8): polling, download, status and history of a job, reconciling a real job (DRAFT-8, DRAFT-9); prices; the production default models; real submissions from the live service.
>
> **Not possible in this session:** image builds and the Compose smoke test; a smoke run against a deployed service; any Node version but 26.
>
> **The limit on the network.** No request goes to `openrouter.ai`, to Northflank or to any deployed service, by any tool, script, test or probe: this session's proxy adds a real, paid key to every request to `openrouter.ai`. The real client is driven only with a `fetch` passed in that touches no network; a service or app in `openrouter` mode gets a mocked `fetch` or a fake client (`createService` falls back to the global `fetch` when none is given); the smoke script runs only against a local fake-mode service on `127.0.0.1`. No secret is used: keys and tokens are synthetic.
>
> **Where things are:**
>
> - The Proof Walk: `docs/specs/v1-video-submissions/proof-walk-milestone-3/` (`walk.mjs`, `output.txt`, `able-to-fail.txt`); its header gives the command. Milestone 2's walk, `proof-walk-milestone-2/` (`walk.mjs`, `output.txt`), was changed by this Milestone.
> - The Milestone's notes: `docs/specs/v1-video-submissions/milestone-3-notes.md`.
> - The documentation the real client was written from: `docs/specs/v1-video-submissions/openrouter-video-api-notes.md` and `real-submission.md`.
> - Friction Reports written or added to in this Milestone: the two files dated 2026-12-22 in `docs/machinery-friction-inbox/`, and a "Seen again" line in `2026-12-12-testers-write-a-whole-stand-in-to-show-their-tests-can-fail.md`.
> - Code far from the change that it depends on or affects: `shared/src/uploads/service.ts` and `objects.ts` (`inspect`, `claim`, `readClaimed`, `releaseClaimConsumed`, the cleanup), `shared/src/videos/fixture-completer.ts` and `active-jobs.ts`, `shared/src/videos/capabilities.ts` and `shared/src/openrouter/catalog-cache.ts`, `provider.ts`, `shared/src/openrouter/key-store.ts`, `shared/src/openrouter/settings-routes.ts` and `settings-pages.ts` (the pages smoke check 13 walks), `shared/src/main.ts`, `.github/workflows/release.yml` (the three smoke steps), `scripts/northflank-deploy.mjs` (`parseSmokeOutput`, `summary`).
>
> **Running things.** Checks, each from `<checkout>/shared`: `pnpm run lint`, `pnpm run typecheck`, `pnpm test`, and `TEST_DATABASE_URL=postgres://media:media-local-dev@127.0.0.1:54330/media pnpm run test:integration` (a disposable local PostgreSQL 18.7 with a synthetic password, already running). One test file: `pnpm exec vitest run --project unit <path>`, or with that `TEST_DATABASE_URL`, `pnpm exec vitest run --project integration <path>`. At the root, `<checkout>`: `npm test` (counts from its summary), `node --test --test-reporter=dot <file>` for one root test file, `node scripts/check-links.mjs`, and the walks: `TEST_DATABASE_URL=postgres://media:media-local-dev@127.0.0.1:54330/media node docs/specs/v1-video-submissions/proof-walk-milestone-3/walk.mjs`, and the same for `proof-walk-milestone-2/walk.mjs` (send their output to a file of your own or to `/dev/null`, never into their `output.txt`). `pnpm run format` writes files and is not among a read-only role's checks. Mutation checks go through the mutation runner (`shared/scripts/mutate.mjs`) as your profile says, never in the project's files. You are the only agent in the checkout; leave it as you found it (`git status` clean). Do not list or drop databases with `psql`: the suites and the walks drop their own.
>
> **Your folder for throwaway files:** `<scratch>/reviewer-TASK-67-round-1/`. Remove it before you report, or name what you left and why.
>
> **Earlier Rounds:** none. This is Round 1.
>
> The report follows your profile's format.

## Tasks

| Task | Task Way | Referee Rounds |
|---|---|---|
| TASK-67.1 A job's uploads are held by the job until it leaves reserved | Contract First | 1 |
| TASK-67.2 `generate_video` accepts images through MCP | Contract First | 1 |
| TASK-67.3 The real `submitVideo` sends one `POST /videos` | Contract First | 1 |
| TASK-67.4 `list_video_models` lists the offered models | Contract First | 1 |
| TASK-67.5 Smoke checks 12 to 17 prove a fake job live | Contract First | 1 |
| TASK-67.6 A full deploy run's summary lists checks 1 to 17 | Test First | 1 |
| TASK-67.7 The docs say how the video tools are used | Build then Test | none: no Referee in this Task Way |

Every Referee Verdict was green in its first Round. Each Task's entry in the backlog holds its Task Contract, or for 67.6 and 67.7 its criteria, with its Examination and its Task Check.

## Cost of each agent

The model is the profile's. Money is not reported by the tool. One agent was started at a time, except the Tester and the Implementer of one Task.

| Role | For | Tokens | Tool calls | Duration | Brief |
|---|---|---|---|---|---|
| Implementer | TASK-67.1 contract | 150,326 | 25 | 211 s | 8.2 KB |
| Implementer | TASK-67.1 code | 119,697 | 40 | 205 s | 4.4 KB |
| Tester | TASK-67.1 blind tests | 181,596 | 52 | 386 s | 4.4 KB |
| Referee | TASK-67.1 Round 1 | 69,606 | 14 | 126 s | 2.3 KB |
| Implementer | TASK-67.2 contract | 171,714 | 26 | 299 s | 8.9 KB |
| Implementer | TASK-67.2 code | 128,292 | 40 | 194 s | 4.6 KB |
| Tester | TASK-67.2 blind tests | 176,191 | 55 | 302 s | 4.9 KB |
| Referee | TASK-67.2 Round 1 | 68,811 | 12 | 129 s | 2.2 KB |
| Implementer | TASK-67.3 contract | 201,242 | 36 | 298 s | 9.4 KB |
| Implementer | TASK-67.3 code | 104,797 | 31 | 210 s | 5.4 KB |
| Tester | TASK-67.3 blind tests | 258,335 | 56 | 410 s | 5.4 KB |
| Referee | TASK-67.3 Round 1 | 92,142 | 16 | 138 s | 3.0 KB |
| Implementer | TASK-67.4 contract | 127,383 | 19 | 249 s | 8.7 KB |
| Tester | TASK-67.4 blind tests | 143,228 | 31 | 163 s | 4.8 KB |
| Implementer | TASK-67.4 code | 91,853 | 24 | 177 s | 4.8 KB |
| Referee | TASK-67.4 Round 1 | 74,477 | 21 | 177 s | 2.7 KB |
| Implementer | TASK-67.5 contract | 221,978 | 35 | 393 s | 11.2 KB |
| web-fetch | TASK-67.5 Examination: GitHub's contexts page (failed: the host did not resolve) | 9,391 | 1 | 4 s | 0.8 KB |
| Implementer | TASK-67.5 code | 135,835 | 39 | 572 s | 6.1 KB |
| Tester | TASK-67.5 blind tests | 269,548 | 75 | 892 s | 5.9 KB |
| Referee | TASK-67.5 Round 1 | 118,606 | 21 | 419 s | 3.3 KB |
| Implementer | TASK-67.6 code | 75,076 | 16 | 130 s | 4.8 KB |
| Tester | TASK-67.6 blind tests | 97,098 | 35 | 166 s | 5.4 KB |
| Referee | TASK-67.6 Round 1 | 37,697 | 7 | 51 s | 4.3 KB |
| Implementer | TASK-67.7 text and tests | 138,937 | 40 | 154 s | 9.4 KB |
| Edge-case Tester | Edge-case Search | 273,058 | 55 | 1,546 s | 7.6 KB |
| Edge-case Tester | Proof Walk Run | 390,966 | 81 | 2,570 s | 10.6 KB |
| Polisher | Milestone Tidying | 345,933 | 105 | 453 s | 6.8 KB |
| Reviewer | Review Round 1 | 312,694 | 57 | 1,128 s | 6.5 KB |
| Implementer | Review Fixes after Round 1 | 93,346 | 36 | 250 s | 8.4 KB |
| **Total** | 30 agents | **4,679,853** | **1,101** | **12,402 s** | |

The Team lead's own usage is not reported to it. It also read two documentation pages through the web-scraping connector, one credit each (GitHub's contexts page and Node 20's globals page).

## What a test cannot show

- **That Node's `fetch` sends a `POST` with a string body a second time after a `421`.** A mocked `fetch` cannot show it. Run on Node 26.15.1 against a loopback server by the Implementer and again by the Team lead: a string body was received twice, a stream once. The tests pin the stream, `duplex` and the `content-length`.
- **What OpenRouter really answers.** The one real call was answered `202`. That it answers each of the seven refusal statuses and a `5xx` as documented, and accepts a data URL for `last_frame` and in `input_references`, rests on its documentation ([the notes](openrouter-video-api-notes.md), sections 1, 7 and 8). The Manager's answer: no second real call is planned; known limits for the release notes.
- **The streamed body against OpenRouter.** On loopback the Node client sends one body with a `content-length` and no chunked encoding, the wire form of the Manager's real call (`curl --data-binary`). The Node client itself was not run against OpenRouter.
- **The smoke script on Node 20 and in a real GitHub Actions run.** No Node 20 could be run here: the session's safety check refused fetching one. Checked against Node 20's documentation, and the one API that page does not name, `Headers.getSetCookie`, was taken out of the script. That `github.run_attempt` begins at 1 and rises with each re-run is from GitHub's documentation, quoted in TASK-67.5's contract.
- **That a live smoke run starts more than 5 seconds after the one before it ended,** so it does not meet that run's last job at the per-user limit: argued from the workflow's steps.
- **That `SMOKE_TEST_CLOCK_SKIP_MS` cannot weaken a live run** is tested for an HTTPS loopback origin, and read in the code: it returns zeros unless the origin is a loopback one that `SMOKE_ALLOW_LOOPBACK_HTTP=1` allows, and `release.yml` sets neither.
- **That production wiring passes no test-only option:** `main.ts` is not in the diff and does not name `openRouter`; read by the Team lead at TASK-67.2's Task Check.
- **Each fact a Task Contract stated about an outside system** was run before the contract was approved, or checked against that system's documentation and recorded in the Milestone Notes ("Facts recorded as not run"), with what became of each.

## Decisions the Team lead took

- **Seven Tasks,** cut otherwise than the Milestone Map's estimate in two places: images are two Tasks, the job service then the tool; the deploy summary is alone and the runbook text goes with the README. The Manager approved the cut (decision 36). TASK-67.6 was worked Test First and TASK-67.7 Build then Test, by their Way Signals.
- **The submit's body is a stream,** so that Node cannot send it a second time on a `421` (TASK-67.3).
- **A rejected storage read of any kind ends the job as `input_unavailable`;** V15's fault is a test wrapper round the `uploads` option, so production has no hook; the fake throws on an image of the wrong length (TASK-67.1).
- **The tool refuses a reference given twice,** since the service would send that image twice in a paid request; a claim the reservation refuses is replied in the words of an `inspect` refusal, with no look-up after it (TASK-67.2).
- **A model that declares no resolutions is listed by `list_video_models`,** with `resolutions: null` and a note that `generate_video` refuses it: the spec defines the list by text input and declared durations. No offered model of the recorded catalog is such a model (TASK-67.4).
- **A new stderr word, `dependency`,** for a smoke check whose needed check failed; the tests' clock is `SMOKE_TEST_CLOCK_SKIP_MS`; the script reads the settings cookie without `Headers.getSetCookie` (TASK-67.5, the last by a correction at Examination).
- **One sentence was added to `docs/SETTINGS.md`** beyond the lines the Milestone made untrue: a job OpenRouter accepted stays active, because the service does not follow a real job to its end yet (TASK-67.7).
- **Two stale lines were fixed by the Team lead after the tidying,** from the Polisher's report: a comment on `claim` in `shared/src/uploads/service.ts`, and the sentence in `docs/CLAUDE-CLIENTS.md` that no tool takes an image argument.
- **`openrouter.ai` points at `127.0.0.1` in this session's `/etc/hosts`,** as a backstop against a test that forgets its mocked `fetch`. It is a setting of the session's machine, not of the repository.
- **Two of the Review's findings were taken after its approval** (the job service's two log lines; one sentence in the tool's description), as cheap and clearly right, and one was recorded as a limit and not fixed (the memory a large real request needs): see Review.

## Friction Reports written

In `docs/machinery-friction-inbox/`:

- `2026-12-22-auto-mode-refuses-a-psql-list-of-test-databases.md` (new; with a "Seen again" line for the refused fetch of Node 20)
- `2026-12-22-an-earlier-proof-walk-goes-red-unseen-when-a-later-milestone-changes-what-it-proves.md` (new)
- `2026-12-12-testers-write-a-whole-stand-in-to-show-their-tests-can-fail.md` (a "Seen again" line)

No break of a rule of the Machinery was found in the agents' work. One Tester named a slip of its own (a temporary file written outside its folder and removed in the same command).

## Still open

- **V20,** for Release: smoke checks 15 and 16 against the live service, and the phone check's three new steps.
- **U5:** no page states a size limit for the submit. A request over one becomes `rejected` with `413`, and the reply explains it. A known limit for the release notes.
- **Known limits for the release notes,** from "What a test cannot show": the refusal statuses and the data URL for `last_frame` and references are documented, not run; the smoke script was not run on Node 20.
- **For DRAFT-8:** under `MEDIA_PROVIDER=openrouter` with the default limits, a user's first accepted real job holds their only slot and blocks every key change, with no end. The settings page's "Try again when it finishes" would mislead there. The live service stays fake.
- **`createService` takes no test hook,** so two proofs of Milestone 2's walk (V2 and V11) keep service wiring of their own.
- **A failed image read is not logged:** the job service logs only an unknown outcome and a paid job whose state could not be written, so `input_unavailable` does not tell a storage outage from a length mismatch.
- **`releaseConsumed` (one upload) has no caller in `shared/src`,** only tests; jobs use `releaseClaimConsumed`. Left as it is.
- **`docs/HANDOFF.md`** is dated 2 December 2026 and was already overtaken by Milestone 2. Not changed.
- **Not run in this session:** the image build and the Compose smoke test.
