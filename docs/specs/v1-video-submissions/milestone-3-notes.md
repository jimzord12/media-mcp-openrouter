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
- **The fake throws on an image whose length is not the recorded one.** A throw is a service fault, not a provider answer, so the job stays `reserved`.
- **The service accepts one reference twice** and would send that image twice. The tool decides whether to refuse it.
- **A claim on an expired upload can wait for the cleanup's storage deletion** while it holds the total-limit lock. The tool's `inspect` refuses an expired upload first, so it takes a race to reach.
- **The fingerprint adds `images` only when the list is not empty,** in the order given, so a text request's fingerprint stays the same and the rows Milestone 2 wrote still match.
- **The service's fake records nothing** (`record: false`). A test or walk that counts submissions hands `createService` a fake of its own, once decision 35's option exists.
- **Opening the gate changes what `lookup` does under `openrouter`:** it reads the row and runs no completer. Nothing moves a real job.
- **Check 5 of the smoke script asserts an exact tool count,** and `app.spec.ts` an exact ordered list. Both change in the Task that registers `list_video_models`.
- **`list_video_models` must list exactly what `generate_video` accepts.** "Offered" is text input and declared durations (`docs/MODELS.md`); the reference capability comes from the model policy, not the catalog.
- **Smoke checks 13 to 17 depend on check 12, and 16 and 17 on 15.** Today's `run` says no check depends on another. Check 16 is timed against check 15's acceptance: over 4 seconds, it sends nothing and fails with `value`.
- **Check 15's upload is consumed by the time checks 16 and 17 run,** so their requests carry no images.
- **The deploy script's test file has 6,770 lines.** One test is run with `node --test --test-reporter=dot --test-name-pattern=...`.

## Facts recorded as not run

Each fact a Task Contract states about an outside system that was not run before the contract was approved is listed here, with its source, and goes to the Edge-case Tester or to the Manager.

- **TASK-67.1, C8: no lock cycle forms** between a reservation's claims, `settle`, the fixture completer, `readClaimed`, the upload cleanup and `saveUpload`. Argued from the lock order in the code, not shown by a forced interleaving. Goes to the Edge-case Search.

## Left out on purpose

- **A second real call,** and any read of `openrouter.ai`.
- **U5:** no page states a size limit for the submit. A request over a limit becomes `rejected` with `413`. A known limit for the release notes.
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
| The whole | `pnpm run format`, `lint`, `typecheck`, `test` and `test:integration` in `shared/`; `npm test` at the root; the Proof Walk |
