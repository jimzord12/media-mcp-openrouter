# Milestone Notes: Milestone 3, Image requests, the real provider, and the live checks (TASK-67)

Kept by the Team lead. They hold only the options that were rejected and why, the traps, what was left out on purpose, and how to prove the work. The status is in TASK-67 and its Tasks in the project's backlog, and each Task's entry holds its Task Contract. [Milestone 2's notes](milestone-2-notes.md) still hold; this file adds to them.

## Options rejected

| Option | Why it was rejected |
|---|---|
| Images as one Task (V1, V4 and V15 together), as the Milestone Map's estimate has it | Two outcomes in two layers: the job service holding a job's uploads (V15), and the tool taking them through MCP (V1, V4). Milestone 2 cut the text path the same way |
| The deploy summary and the phone-check text as one Task, as the estimate has it | Two outcomes in two parts of the repository. The summary's count is root code with its own test; the runbook text goes with the README in a docs Task |
| The provider client option of `createService` (decision 35) as a Task of its own | No outcome a user could observe. It goes with the tool's Task, whose tests through MCP are the first to need it |
| Milestone 2's Proof Walk changed in a Build Task | The walk is the Edge-case Tester's. It drops its copied wiring in Proof Walk Run, when this Milestone's walk is written |
| The reply wording for `403` and `413` in the tool's Task | Decision 34 puts it in the Task that builds the real `submitVideo`, the only source of those statuses |

## Traps

- **Nothing goes to `openrouter.ai`.** The session's proxy adds a real, paid key to any request to that host, whatever key the request carries. Every test of the real client uses a mocked `fetch`, and the service runs with `MEDIA_PROVIDER=openrouter` only with one. Every brief of an agent that runs code says so.
- **The one real submission is made** ([real-submission.md](real-submission.md)): `tbc/mischief-1`, 3 seconds, `480p`, `16:9`, no audio, one 854 by 480 PNG as `first_frame`; answered `202` with `id`, `polling_url` and `status` `pending`; 1.5 US cents. It is never made again.
- **`createService` falls back to the global `fetch`.** A service built with `MEDIA_PROVIDER=openrouter` and no `fetch` or `openRouter` would reach the real host. Every test and walk that builds one passes a mocked `fetch` or a client.
- **Node's `fetch` sends a `POST` with a string or byte body a second time, by itself, when the answer is `421`** (run on Node 26.15.1, undici 8.14.1, against a loopback server). A mocked `fetch` cannot show it. The submit's body is therefore a `ReadableStream` with `duplex: 'half'` and an explicit `content-length`: a stream cannot be replayed.
- **The submit does not share the `GET`s' `request` helper,** which cannot tell a timeout, a lost connection and a redirect apart. It shares the base and the protections only.
- **The body of an answer that is not 2xx is never read,** only cancelled: it can echo the key or the prompt. A 2xx body has no size cap: a cap could lose the ID of a paid job.
- **The job service logs two things and no more:** an unknown outcome's cause, before the settling write, and the provider's job ID when the write after an accepted submission throws, since the row then keeps no trace of a paid job. Never the key, the prompt, an image or an error's text. A job that something else moved first is returned as it stands, and its provider job ID is then neither stored nor logged. Whoever reconciles from the error line checks the row first: a commit can go through although its answer was lost.
- **The refusal statuses are exactly seven:** `400`, `401`, `402`, `403`, `404`, `413`, `429`. Any other status is unknown, another 4xx such as `409` or `499` too, though `VideoSubmissionOutcome`'s comment says "400 to 499" and the table's check takes any 4xx.
- **The base is fixed and callers name a path** (`client.ts`). The submit is the client's first `POST` and its first body; `request` sends `GET` only today. The submit's timeout is 60 seconds, not the client's 18.
- **The upload claim locks the upload's row,** inside the job's transaction, after the `users` row lock and the advisory lock `(71381656, 2)`. The upload reservation takes `(71381656, 1)` and then the grant and user rows. A Task that makes one transaction take both keys must fix one order.
- **`claim` answers an upload already claimed by the same claim ID** and refuses any other claim as unavailable. A concurrent identical call therefore sees "unavailable" from `inspect` (the tool, step 2) or from `claim` (the reservation), and both must end in the first call's job, not in a refusal (V4).
- **`inspect` reads without a lock.** An upload it saw as free can be claimed before the reservation: the reservation's own claim is what decides.
- **`readClaimed` opens its own transaction and holds a share lock on the upload's row while it reads storage.** It is called after the reservation committed, never inside it.
- **`settle` is the one move out of `reserved`.** It opens the transaction that also calls `releaseClaimConsumed(userId, jobId, at, tx)`. The fixture completer's `interrupted` path already releases on its own transaction (Milestone 2).
- **A reservation names its uploads only in `input.images`.** The service claims them last, after the counts and just before the insert, so every other refusal and an existing job claim nothing. It adds `uploads: [{ reference, role }]` to the stored settings from what its claims return.
- **A rejected storage read of any kind is an outcome,** the one throw in `start` that is: the job ends `rejected` with `input_unavailable` and `start` returns it. The object store itself refuses bytes of another length than the upload recorded.
- **V15's fault needs no production hook.** `settle` and the completer both call `releaseClaimConsumed` after the state write on the same transaction, so a test wraps the `uploads` option (`faultBeforeRelease` in the support module) and throws there.
- **A test that holds a barrier inside a storage read can pass without proving its wait:** `start` turns any failed read, a barrier's timeout too, into the `input_unavailable` outcome. Such a test asserts that the barrier opened.
- **The fake throws on an image whose length is not the recorded one.** A throw is a service fault, not a provider answer, so the job stays `reserved`.
- **The service accepts one reference twice** and would send that image twice. The tool decides whether to refuse it.
- **A claim on an expired upload can wait for the cleanup's storage deletion** while it holds the total-limit lock. The tool's `inspect` refuses an expired upload first, so it takes a race to reach.
- **The tool refuses a reference given twice,** before the first look-up: no job can have such inputs.
- **The second look-up runs only on an exposed `not_found` from `inspect`.** A claim the reservation refuses needs none: the reservation looks the request ID up under its lock before it claims, so an identical call that won is `existing`.
- **Holding the first call in `submitVideo` does not test the second look-up:** a second call that starts after the claim finds the job in step 1. The tests hold the second call's `inspect` instead (`holdInspect` in `tests/support/video-tool.ts`), before or after it reads.
- **A repeated frame role is passed to the resolver, not merged,** so two first frames are refused and neither is dropped.
- **A given `openRouter` is the one client of the whole service** (jobs, catalog, key checks); `config.mediaProvider` still decides the model policy.
- **The fingerprint adds `images` only when the list is not empty,** in the order given, so a text request's fingerprint stays the same and the rows Milestone 2 wrote still match.
- **The service's fake records nothing** (`record: false`). A test or walk that counts submissions hands `createService` a fake of its own, once decision 35's option exists.
- **Opening the gate changes what `lookup` does under `openrouter`:** it reads the row and runs no completer. Nothing moves a real job.
- **Three places pin the whole tool list:** `TOOL_NAMES` in the smoke script (check 5 asserts the exact count), the ordered list in `tests/unit/app.spec.ts`, and `toolNames` in `tests/integration/generate-video-tool.spec.ts`. All change in the commit that registers a tool.
- **`list_video_models` has no rule of its own for "offered":** it asks `generate_video`'s resolver about a request that names the model and nothing else (`compatibleModels`, `resolveVideoRequest`). The reference capability and the defaults come from the model policy, not the catalog.
- **A model that declares no resolutions is listed,** with `resolutions: null` and a note: the resolver accepts it, and it is `generate_video`'s price confirmation that refuses it. No offered model of the recorded catalog is such a model.
- **Smoke checks 13 to 17 depend on check 12, and 16 and 17 on 15.** A check whose dependence failed sends nothing and fails with the reason word `dependency`, on stderr only. Check 16 is timed against check 15's acceptance: over 4 seconds, it sends nothing and fails with `value`.
- **The smoke tests' clock is `SMOKE_TEST_CLOCK_SKIP_MS=<a>,<b>`:** `a` is added to the elapsed time check 16 reads, `b` to check 17's. It counts only for a loopback origin that `SMOKE_ALLOW_LOOPBACK_HTTP=1` allows, and can only add elapsed time, so it cannot turn a failing live check into a passing one. `release.yml` never sets it.
- **Checks 6 and 12, 8 and 13, and 9 and 15 call the same tools.** A test's stub that breaks one check changes only that check's own call, told apart by its order in the run, the upload's role or the request ID's suffix.
- **Every service a smoke test file starts on one database shares one movable clock:** services with different clocks would read each other's jobs as active. The harness moves it on between runs, so no run meets the last run's job.
- **Check 11's request ID stays `smoke-run-<run>`,** without the attempt: a re-run gets its job back on purpose. The new checks' IDs are `smoke-video-<run>-<attempt>-<suffix>`.
- **A re-run with the same run ID and the same attempt fails check 15,** rightly: its new upload makes the inputs differ under the same request ID.
- **Check 15's upload is consumed by the time checks 16 and 17 run,** so their requests carry no images.
- **Under `openrouter` with the default limits, a user's first accepted real job holds their only slot and blocks every key change, with no end,** until DRAFT-8 follows real jobs. The live service stays fake, so nobody meets it; the README and `docs/SETTINGS.md` say so. The settings page's "Try again when it finishes" would mislead there.
- **The deploy script's tests take their reference full run from shared fixtures** (`CHECK_NAMES`, `checkLines`, `rowsFor`), so a change to the number of checks moves most of the file's summary tests at once: 156 failed before the two-line change.
- **The deploy script's test file has 6,770 lines.** One test is run with `node --test --test-reporter=dot --test-name-pattern=...`.

## Facts recorded as not run

Each fact a Task Contract states about an outside system that was not run before the contract was approved is listed here, with its source, and goes to the Edge-case Tester or to the Manager.

- **TASK-67.3, C1: OpenRouter accepts the submit's body sent as a stream with an explicit `content-length`,** and the `accept` header. No page says so. The Manager's answer: the one real call was `curl --data-binary @file` with `Content-Type: application/json`, one body with a `content-length` and no chunked encoding, which is the wire form the loopback run saw from the Node client. So: the same wire form as the real call, by the loopback run; the Node client itself was not run against OpenRouter. `submit-video-real.spec.ts` fails if the body becomes replayable again (it asserts a `ReadableStream`, `duplex` and the `content-length`).
- **TASK-67.3, C4: OpenRouter answers each of the seven refusal statuses, and a `5xx`, as its pages say.** From the documentation notes, sections 1 and 8. The one real call was answered `202`. The Manager's answer: it stays not run, no second real call is planned; a known limit for the release notes.
- **TASK-67.3, C2: a data URL is accepted for `last_frame` and in `input_references`.** From the notes, sections 7 and 8. The real call sent a `first_frame` only. The Manager's answer: the same, a known limit for the release notes.
- **TASK-67.5, C12: the smoke script runs on Node 20.** The release runner's own Node runs it, and no Node 20 could be run here. Checked against Node 20's documentation (`performance`, `Headers` and `fetch` are globals there); the script does not use `Headers.getSetCookie`, which that page does not name. Goes to the Manager: the first live smoke run shows it.
- **TASK-67.5, C11: a live smoke run starts more than 5 seconds after the one before it ended,** so it does not meet that run's last job at the per-user limit. Argued from the workflow's steps, not measured. Goes to the Manager, for Release.
- **TASK-67.5, C13: `github.run_attempt` begins at 1 and rises with each re-run, and a re-run keeps `github.run_id`.** From GitHub's documentation, quoted in the contract. Goes to the Manager: Release's first re-run shows it.
- **TASK-67.1, C8: no lock cycle forms** between a reservation's claims, `settle`, the fixture completer, `readClaimed`, the upload cleanup and `saveUpload`. Argued from the lock order in the code when the contract was approved. **Now run,** by the Edge-case Search: `video-job-upload-locks.spec.ts` forces five interleavings (a claim against the cleanup, a claim against a `settle`, a `settle` against a reservation, the completer against a `settle`, the completer against a storage read), each opening only once the other side waits on a lock, and each ends without a deadlock. Still argued, not run: `saveUpload` against a claim, which would need a reference named before it is issued.

## Left out on purpose

- **A second real call,** and any read of `openrouter.ai`.
- **U5:** no page states a size limit for the submit. A request over a limit becomes `rejected` with `413`. A known limit for the release notes.
- **A cap on one request's image bytes, or a body built in pieces.** The real client holds the images, each base64 string, the JSON string and its encoded copy at once: the Reviewer measured a peak of 174 MiB for 4 images of 4 MiB, 279 MiB for 9 and 461 MiB for 16, in a process holding nothing else, against the 256 MB instance the V1 specification proposes. Only real mode builds that body, and the live service stays fake. To settle before real mode is enabled: a known limit for the release notes, and for DRAFT-8.
- **V20:** proven in Release. This Milestone writes the phone-check text only.
- **Polling, download and reconciling a real job:** DRAFT-8.
- **Building the image and the Compose smoke test:** a cloud session can do neither.

## How to prove the work

| Criterion | Proof |
|---|---|
| V1, V4, V15 | `pnpm run test:integration` in `shared/`, with `TEST_DATABASE_URL` on a disposable PostgreSQL 18 and the S3 double |
| V17 | `pnpm test` in `shared/`: the real client against a mocked `fetch` |
| V18 | `pnpm test` and the tool-level integration tests |
| V19 | `tests/integration/smoke-live.spec.ts`, the script against a local service in fake mode |
| V21 | `npm test` at the root |
| The runbook and the README | `npm test` at the root (`tests/deploy-runbook.test.mjs`), `node scripts/check-links.mjs` |
| V20 | Open: Release's smoke Proof Walk and the phone check |
| The whole | `pnpm run format`, `lint`, `typecheck`, `test` and `test:integration` in `shared/`; `npm test` at the root; the Proof Walk, `proof-walk-milestone-3/walk.mjs` (its header gives the command), and Milestone 2's, which this Milestone changed |

The Proof Walk builds every service with `createService`, hands it a recording fake as `openRouter`, and replaces the global `fetch` with one that refuses and counts any host but `127.0.0.1`. It shows V15's shared transactions by PostgreSQL's `xmin`, and its faults by a database trigger that makes every release fail. It cannot reach V15's fault at step 6 (`key_changed`) from outside: the key lock makes that step unreachable, so only the integration test with a stub key store shows it. Two proofs of Milestone 2's walk (V2 and V11, which need a job-service hook) keep wiring of their own, since `createService` takes no hook.
