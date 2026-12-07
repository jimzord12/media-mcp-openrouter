# Milestone Map: Release Batch v1-shared-service

**Status:** Milestone Map, approved. It was the Draft Milestone Map, written by the Solutions Architect on 7 December 2026 in Decomposition, from [the Approved Spec](spec.md) (approved by the owner on 7 December 2026, for the spec at commit e9d7731; recorded at d345dca).

**Approval:** approved by the owner on 7 December 2026, with an explicit "yes". The Manager asked the owner in its session: "do you approve the Milestone plan? Reply 'yes', or say what to change", with the map as it stood at commit 35e2879, and the owner answered "yes". Recorded by the Manager, to which the answer was given. The approver is the owner (the batch holds Feature Requests).

**Milestone Map Approval Rounds:** Round 1 started on 7 December 2026, written by the Manager when it started the Round's Reviewer. Round 1 ended on findings: [milestone-map-review-round-1.md](milestone-map-review-round-1.md). Round 2 started on 7 December 2026 and ended on findings: [milestone-map-review-round-2.md](milestone-map-review-round-2.md). Round 3 started on 7 December 2026, on the diff since Round 2 and the two core checks. Round 3 ended on one finding: [milestone-map-review-round-3.md](milestone-map-review-round-3.md). Round 4 started on 7 December 2026, on the diff since Round 3. Round 4's verdict is APPROVE, and the Manager's Milestone Map Examination found nothing to send back: [milestone-map-review-round-4.md](milestone-map-review-round-4.md).

## 1. Dependency Map

From the Spec and Code Survey: for each section of [the spec](spec.md), what it touches in the code, what it needs first, and what is risky.

| Spec section | Code it touches | Needs first | Risk |
|---|---|---|---|
| 4.1 What starts a run; `validate`; each job's first-step check; `expected_commit`; rulesets | New `.github/workflows/release.yml`, `scripts/release-validate.mjs`, `tests/release-validate.test.mjs` | `ci.yml` gains `workflow_call` | GitHub's tag-ref Environments, `triggering_actor`, single-job re-runs and ruleset bypass are proven only by documentation until P14's experiment; the rulesets and the secret-less Environment are the owner's, at one Delivery visit |
| 4.1 Checked build on `batch/**` | `release.yml`, `ci.yml` | `workflow_call` | `ci.yml` today triggers on pull requests and pushes to `main` only, with a workflow-level concurrency group; both change |
| 4.1 `mode: deploy`, read calls, summary | New `scripts/northflank-deploy.mjs`, `tests/northflank-deploy.test.mjs` (root; the root `npm test` runs `node --test` after `scripts/build.mjs`) | Nothing in the code | The Northflank API shapes come from the docs; first live use is in Release |
| 4.1 `mode: rollback`, attestation | The deploy script; `release.yml`'s build job (`actions/attest-build-provenance`) | `mode: deploy` (shares the read calls and image change) | `gh attestation verify` flags (`--signer-workflow`, `--source-ref`, `--source-digest`) as documented; the fallback (rebuild from the tag) is in the spec |
| 4.1 `pause`, `restart`, `logs` | The deploy script | `mode: deploy`'s client and output rules | The logs API pages at 1000 lines; pino lines arrive as `stdout F {json}` and must be parsed for `level` only |
| 4.1 CI coexistence | `.github/workflows/ci.yml` (concurrency, `workflow_call`) | none | A wrong group cancels a run on `main`; the Sites Worker job must keep running unchanged |
| 4.2 B2 storage in fixture mode, production refusal, `upload_storage` | `shared/src/config.ts` (storage settings are built today only when `mediaProvider === 'openrouter'`, line 252), `shared/src/uploads/objects.ts` (`createUploadObjectStore` returns the fake store whenever the provider is `fake`, line 277; with OpenRouter and no settings it returns a store that refuses), `shared/src/mcp/server.ts` (`get_service_info`), `shared/compose.yaml` | none | The OpenRouter-mode case without settings stays a refusing store, as the spec now says; `NODE_ENV` defaults to `production`, so `tests/unit/config.spec.ts`, `provider.spec.ts` and `integration/service.spec.ts` meet the new rule |
| 4.2 TLS rule and pool options | `shared/src/config.ts` (base config), `shared/src/db/client.ts` (`connectDatabase` passes `connectionString` straight to `pg.Pool`) | none | node-postgres lets a parsed URL override explicit `ssl`; the spec strips the parameters to avoid it |
| 4.2 Connection check | `shared/src/db/migrate.ts` (one-shot entry point today: runs migrations, logs `applied`), `client.ts` (`appliedMigrationCount`) | TLS rule (same options) | `appliedMigrationCount` already answers 0 on an empty database (`client.ts`); `--check` must keep that and add the read-only transaction |
| 4.2 Pinned base images | `shared/Dockerfile` (two `FROM node:26-bookworm-slim` lines, plus stage aliases), `shared/scripts/lint.mjs` | none | Stage-alias `FROM base` lines are not images and must not fail the check |
| 4.2 `/readyz` | `shared/src/app.ts` line 81: the reason is in the public body today | none | Low |
| 4.2 Smoke script | New `shared/scripts/smoke-live.mjs`, `shared/tests/integration/smoke-live.spec.ts` | Storage (`upload_storage`), `/readyz` change (checks 1 and 6 assert them) | The spec starts the app in the test process and runs the script as a child; the integration project runs files serially (`fileParallelism: false`) |
| 4.2 Runbook | New `docs/DEPLOY.md` | Every other section (it names their variables and commands) | Must hold no identifier |
| 5 The Release, Step by Step | Release's work, not a Milestone's | All three Milestones | First live use of everything; D-1 to D-5 |
| 6 Criteria P1–P14, L1–L10 | As above | | R criteria are proven in Release |

## 2. Milestones

Three Milestones, **run one at a time, in the order 1, 2, 3**, as Delivery runs every Release Batch's Milestones, each with its Pit Stop before the next Brief. DRAFT-11 is two (score 4), DRAFT-12 one (score 3).

| # | Milestone | Work Request | Spec sections | Criteria | Proof idea | Risks it carries | Depends on |
|---|---|---|---|---|---|---|---|
| 1 | **Release workflow** | DRAFT-11 (TASK-13) | 4.1: triggers, `validate`, the security bar and trust table, attestation, CI coexistence, permissions | P1, P2, P5, P6, P7, P10, P14 | A push to the probe Batch Branch shows the checks running before the build of `build-<SHA>`, and the attestation verified by the command `rollback` will use; `node --test` of `release-validate.mjs` refuses a branch ref, a moved tag (`expected_commit`), an actor or triggering actor not on `RELEASE_ACTORS`, and each bad input; the workflow file shows every dispatched job but the CI caller checking on its own first steps; the token-path experiment shows each row the spec says is tried refused, then cleaned up | GitHub's tag-ref Environments, `triggering_actor`, single-job re-runs, ruleset bypass and attestation flags are known only from documentation until P14; the probe dispatch may be refused before `release.yml` is on `main` (spec's decision 21 fallback) | none |
| 2 | **Deploy script** | DRAFT-11 (TASK-13) | 4.1: `mode: deploy`, `rollback`, `pause`, `restart`, `smoke`, `logs`, what the script prints; the smoke step | P3, P4, P8, P9, P11, P12, P13 | `node --test` against the mocked API: the deploy's call order, a failed migration stopping before the service changes, a forged label without attestation refused, `pause` accepting "already paused", the log watch's three endings, and no marker string in any output. **Its Review checks P6 and P10 again on the changed `release.yml`** (spec 4.1): a duty, not ownership; P6 and P10 stay in Milestone 1 | Northflank's API shapes come from its docs; first live use is in Release. The logs API pages at 1000 lines; pino lines are parsed for `level` only | Milestone 1: the workflow calls the script's modes, and `rollback` uses Milestone 1's verification command verbatim |
| 3 | **Live service** | DRAFT-12 (TASK-15) | 4.2 | L1–L10 | The smoke script, run against the app started locally, passes all eleven checks, and each broken case fails exactly its check; **`smoke-live.spec.ts` invokes the script with exactly the variables and arguments `release.yml`'s smoke step passes, and asserts the exit status and the output lines the smoke step and the deploy summary read; Milestone 3's Review compares them with `release.yml` and the deploy script**; the Compose stack still starts; production config refuses plaintext and missing storage; `--check` reports 0 on an empty database and changes nothing | node-postgres lets a parsed URL override explicit `ssl` (the spec strips the parameters); `NODE_ENV` defaults to `production`, so existing config tests meet the new rules; Dockerfile stage-name `FROM`s must not fail the pin check; the runbook must hold no identifier | Milestones 1 and 2: the runbook names their Environment secrets, `RELEASE_ACTORS`, the dispatch inputs and `rollback`'s exact verification command (and changes if Milestone 1 takes the attestation fallback); the smoke script follows the invocation Milestone 2's smoke step fixes |

**Contracts between Milestones.**
- **The attestation verification command:** Milestone 1 fixes the command and its flags. Milestone 2's `rollback` uses it verbatim, and Milestone 2's Review compares the two.
- **The smoke step's invocation:** Milestone 2 fixes it in `release.yml`: the environment variable and argument names, the exit status, and the output lines the deploy summary reads, including who refuses `checks: full` without a smoke token. Milestone 3 builds the script to it.
- **The names the runbook copies:** Milestones 1 and 2 own, in `release.yml`, the Environment's secret names, `RELEASE_ACTORS`, the dispatch inputs and `rollback`'s exact verification command. `docs/DEPLOY.md` uses them verbatim, and Milestone 3's Review compares them.

### What each Milestone proves in Delivery, and what waits for Release

The Reviewer marks the Delivery part proven. A criterion the spec marks R (P9, L6, L7, L8, L10) is listed in the Milestone's evidence as not proven in Delivery, to be proven in Release by the step named, and its backlog criterion stays open until then; the Manager ticks it at Release Reporting, from the closing report, in a records-only pull request into the main branch, the one that carries the Release's Friction Report when there is one; after a rollback, a criterion the closing report does not show proven stays open. For a D,R criterion, only its Delivery part is marked: its checkbox is ticked in Delivery, with its Release part listed as open (decision 28).

| Criterion | Milestone | Delivery | Release |
|---|---|---|---|
| P1, P2, P6, P7 | 1 | The workflow file, `node --test` and P14 | The API reads in Pre-launch, the Release Candidate Cut activity read, the deploy run's verification, and smoke check 6 live |
| P9 | 2 | The read calls and the stop-before-change, through P4's tests | The deploy run |
| L6 | 3 | L5, and Milestone 2's `smoke` and `restart` modes | The four runs of the smoke Proof Walk |
| L7 | 3 | The runbook's Smoke Proof Walk row | The owner's phone check |
| L8 | 3 | None in Milestone 3: the memory reading is P11's, in Milestone 2 | The closing report and its `docs/RELEASES.md` row |
| L10 | 3 | L9, and the runbook's connection-check row | Pre-launch item 3 |

### Expected Tasks

Decomposition cuts no Tasks: each Milestone's Team lead cuts them in Research. These are the spec's estimates (section 11), to check each Milestone against the Milestone Task Limit of 8.

| Milestone | Expected Tasks | If a title with "and" is cut in two |
|---|---|---|
| 1 Release workflow (6) | CI's `workflow_call`; CI's concurrency; `release-validate.mjs` and its tests; the push trigger (checked build, attestation, self-verification, pruning); the dispatched jobs (`validate`, each job's first-step checks, permissions, Environment, concurrency) with the `environment:` key check (spec: Task 5 of DRAFT-11); the token-path experiment (P14) | At most 8 |
| 2 Deploy script (6) | Read calls and migration run; image change, resume, rollout and summary; `rollback` with the attestation check; `pause` and `restart`; `logs`; the smoke step | 8 or 9. At 9 it is over the limit, and it is split in advance as **2a** (read calls and migration run, image change, resume and rollout, summary, the smoke step and `mode: smoke`: P3, P4, P9; depends on Milestone 1) and **2b** (`rollback`, `pause`, `restart`, `logs`: P8, P11, P12, P13; depends on 2a; its P12 tests run the marker over every mode, `deploy` included). If split, the smoke invocation is fixed in 2a and the attestation comparison is 2b's Review. If the Team lead's cut gives nine Tasks, it tells the Manager before Build, and the Milestone is delivered as those two parts: the first part keeps the Research done and its Tasks, the second starts at its own Briefing, and the Manager records both backlog entries in place of the Milestone's one. No Size Score changes in Delivery (decision 26; this replaces spec section 11's re-score sentence); each part's Review checks P6 and P10 again on `release.yml` |
| 3 Live service (8) | Storage in fixture mode with the production refusal; the store selection reported by `get_service_info`; the TLS rule and pool options; the connection check; pinned base images and their lint check; `/readyz` without a reason; the smoke script with its integration spec; the runbook | At the limit. Over 8, it is split in advance as **3a** (storage, TLS, the connection check, the images, `/readyz`) and **3b** (the smoke script and the runbook). 3a: L1, L2, L3, L4, L9; depends on Milestones 1 and 2. 3b: L5, L6, L7, L8, L10; depends on 3a. If split, Milestone 3's two comparisons are 3b's Review, and the split is run, and the backlog entries handled, as for Milestone 2. No Size Score changes in Delivery (decision 26; this replaces spec section 11's re-score sentence) |

**Every criterion in exactly one Milestone:** P1, P2, P5, P6, P7, P10, P14 in Milestone 1; P3, P4, P8, P9, P11, P12, P13 in Milestone 2; L1 to L10 in Milestone 3. With either split or both (2a: P3, P4, P9; 2b: P8, P11, P12, P13; 3a: L1, L2, L3, L4, L9; 3b: L5, L6, L7, L8, L10), every criterion still has exactly one Milestone and there is no cycle: 1 → 2 (or 2a → 2b) → 3 (or 3a → 3b). The spec's section 5 is this batch's Release, not a Milestone.

## 3. The owner's one Delivery visit

During Milestone 1, before P14's experiment, the owner (through the Manager) creates the two rulesets and the secret-less `production` Environment with `RELEASE_ACTORS`, and reads the installed GitHub Apps (spec section 4.2, the runbook's Delivery row; departure D-4). **The Manager asks for it at Milestone 1's Briefing.** Every Task but P14's goes on meanwhile. If the visit has not happened when every other Task is committed, the Milestone waits and the Manager reports it. Milestone 1's Team lead then lists the `v*` tags (none) and runs P14. Nothing else in Delivery needs the owner.

## 4. Order and shared files

**Order: 1, 2, 3.** The workflow first: it holds the batch's least-known parts and the security bar, and its push trigger must be on the Batch Branch before Release, because the Pre-launch Checklist needs the Batch Branch's checked `build-<SHA>` image. The deploy script second, against Northflank's documented API, since it fills in the workflow's steps. The live service last, since its runbook and smoke script follow both. If GitHub refuses Milestone 1's probe dispatch because `release.yml` is not on `main`, P14's rows T5 and T6 are shown by the workflow file and `node --test` only, and the Manager records that the bar rests on them for those rows (decision 21).

**Merges.** The Manager merges every Milestone, from Milestone 1 on, passing the head SHA it last read (spec 4.1, "Every merge").

The files each Milestone changes, as information for its Review:

| Milestone | Files it changes |
|---|---|
| 1 Release workflow | `.github/workflows/release.yml`, `.github/workflows/ci.yml`, `scripts/release-validate.mjs`, `tests/release-validate.test.mjs` |
| 2 Deploy script | `scripts/northflank-deploy.mjs`, `tests/northflank-deploy.test.mjs`, `.github/workflows/release.yml` (the modes' steps and the smoke step) |
| 3 Live service | `shared/src/config.ts`, `shared/src/db/client.ts`, `shared/src/db/migrate.ts`, `shared/src/uploads/objects.ts`, `shared/src/mcp/server.ts`, `shared/src/app.ts`, `shared/Dockerfile`, `shared/scripts/lint.mjs`, `shared/compose.yaml`, `shared/scripts/smoke-live.mjs`, `shared/tests/**`, `docs/DEPLOY.md` |
