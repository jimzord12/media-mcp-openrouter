# Milestone Map: Release Batch v1-shared-service

**Status:** Draft Milestone Map, written by the Solutions Architect on 7 December 2026 in Decomposition, from [the Approved Spec](spec.md) (approved by the owner on 7 December 2026, for the spec at commit e9d7731; recorded at d345dca). Not approved.

**Approval:** pending. The approver is the owner (the batch holds Feature Requests).

**Milestone Map Approval Rounds:** Round 1 started on 7 December 2026, written by the Manager when it started the Round's Reviewer. Round 1 ended on findings: [milestone-map-review-round-1.md](milestone-map-review-round-1.md).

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
| 4.2 Connection check | `shared/src/db/migrate.ts` (one-shot entry point today: runs migrations, logs `applied`), `client.ts` (`appliedMigrationCount`) | TLS rule (same options) | `appliedMigrationCount` on an empty database, before the migrations table exists, must answer 0, not fail |
| 4.2 Pinned base images | `shared/Dockerfile` (two `FROM node:26-bookworm-slim` lines, plus stage aliases), `shared/scripts/lint.mjs` | none | Stage-alias `FROM base` lines are not images and must not fail the check |
| 4.2 `/readyz` | `shared/src/app.ts` line 81: the reason is in the public body today | none | Low |
| 4.2 Smoke script | New `shared/scripts/smoke-live.mjs`, `shared/tests/integration/smoke-live.spec.ts` | Storage (`upload_storage`), `/readyz` change (checks 1 and 6 assert them) | The spec starts the app in the test process and runs the script as a child; the integration project runs files serially (`fileParallelism: false`) |
| 4.2 Runbook | New `docs/DEPLOY.md` | Every other section (it names their variables and commands) | Must hold no identifier |
| 5 The Release, Step by Step | Release's work, not a Milestone's | All three Milestones | First live use of everything; D-1 to D-5 |
| 6 Criteria P1–P14, L1–L10 | As above | | R criteria are proven in Release |

## 2. Milestones

Three Milestones: DRAFT-11 is two (score 4, twelve Tasks: six and six), DRAFT-12 one (score 3, eight Tasks). Each fits the Milestone Task Limit of 8.

| # | Milestone | Work Request | Spec sections | Criteria | Proof idea | Depends on |
|---|---|---|---|---|---|---|
| 1 | **Release workflow** | DRAFT-11 (TASK-13) | 4.1: triggers, `validate`, the security bar, attestation, CI coexistence, permissions | P1, P2, P5, P6, P7, P10, P14 | A push to the Batch Branch shows the checks running before the build of `build-<SHA>`, and the attestation verified by the rollback's own command; `node --test` of `release-validate.mjs` refuses a branch ref, a moved tag (`expected_commit`), `github-actions[bot]` as actor or triggering actor, and each bad input; the workflow file shows every dispatched job checking on its own first step; the token-path experiment shows each row of the trust table refused, then cleaned up. Needs the owner once, early, for the rulesets and the secret-less `production` Environment | none |
| 2 | **Deploy script** | DRAFT-11 (TASK-13) | 4.1: `mode: deploy`, `rollback`, `pause`, `restart`, `smoke`, `logs`, what the script prints; the smoke step | P3, P4, P8, P9, P11, P12, P13 | `node --test` against the mocked API: the deploy's call order, a failed migration stopping before the service changes, a forged label without attestation refused, `pause` accepting "already paused", the log watch's three endings, and no marker string in any output | Milestone 1 (the workflow calls the script's modes) |
| 3 | **Live service** | DRAFT-12 (TASK-15) | 4.2 | L1–L10 | The smoke script, run against the app started locally, passes all eleven checks, and each broken case fails exactly its check; the Compose stack still starts; production config refuses plaintext and missing storage; `--check` reports 0 on an empty database and changes nothing | none (the smoke step that calls its script is Milestone 2's) |

**Order.** The workflow first: it holds the batch's least-known parts (GitHub's tag, re-run, ruleset and attestation behaviour) and the security bar, and its push trigger must be on the Batch Branch before Release, because the Pre-launch Checklist needs the Batch Branch's checked `build-<SHA>` image. The deploy script second, against Northflank's documented API. The live service last; Milestones 2 and 3 do not depend on each other and could swap. If GitHub refuses Milestone 1's probe dispatch because `release.yml` is not on `main`, P14's rows T5 and T6 are shown by the workflow file and `node --test` only, and the Manager records that the bar rests on them for those rows (decision 21).

**The expected Tasks.** Decomposition cuts no Tasks: each Milestone's Team lead cuts them in Research. These are the spec's own estimates (section 11), given so that each Milestone's size can be checked against the Milestone Task Limit of 8:

| Milestone | Expected Tasks |
|---|---|
| 1 Release workflow (6) | CI's `workflow_call`; CI's concurrency and the `environment:` key check; `release-validate.mjs` and its tests; the push trigger (checked build, attestation, self-verification, pruning); the dispatched jobs (`validate`, each job's first-step checks, permissions, Environment, concurrency); the token-path experiment (P14) |
| 2 Deploy script (6) | Read calls and migration run; image change, resume, rollout and summary; `rollback` with the attestation check; `pause` and `restart`; `logs`; the smoke step |
| 3 Live service (8) | Storage in fixture mode with the production refusal; the store selection reported by `get_service_info`; the TLS rule and pool options; the connection check; pinned base images and their lint check; `/readyz` without a reason; the smoke script with its integration spec; the runbook |

**Every criterion in exactly one Milestone:** P1, P2, P5, P6, P7, P10, P14 in Milestone 1; P3, P4, P8, P9, P11, P12, P13 in Milestone 2; L1 to L10 in Milestone 3. The spec's section 5 is this batch's Release, not a Milestone.

## 3. The owner's one Delivery visit

During Milestone 1, before P14's experiment, the owner (through the Manager) creates the two rulesets and the secret-less `production` Environment with `RELEASE_ACTORS`, and reads the installed GitHub Apps (spec section 4.2, the runbook's Delivery row; departure D-4). Milestone 1's Team lead then lists the `v*` tags (none) and runs P14. Nothing else in Delivery needs the owner.

## 4. Parallel work and shared files

| Milestone | Files it changes | Shares with |
|---|---|---|
| 1 Release workflow | `.github/workflows/release.yml`, `.github/workflows/ci.yml` (with the CI check on `environment:` keys), `scripts/release-validate.mjs`, `tests/release-validate.test.mjs` | Milestone 2: `release.yml` |
| 2 Deploy script | `scripts/northflank-deploy.mjs`, `tests/northflank-deploy.test.mjs`, `release.yml` (the modes' steps and the smoke step) | Milestone 1: `release.yml` |
| 3 Live service | `shared/src/config.ts`, `shared/src/db/client.ts`, `shared/src/db/migrate.ts`, `shared/src/uploads/objects.ts`, `shared/src/mcp/server.ts`, `shared/src/app.ts`, `shared/Dockerfile`, `shared/scripts/lint.mjs`, `shared/compose.yaml`, `shared/scripts/smoke-live.mjs`, `shared/tests/**`, `docs/DEPLOY.md` | none |

- **Milestone 2 runs after Milestone 1**, since both change `release.yml`.
- **Milestone 3 can run beside Milestone 1 or 2**: it shares no file with them. The one thing between them is the smoke script's contract, fixed by the spec: its path, `checks`, `persist_from`, the public origin and the smoke token. Milestone 2 calls the script by that contract before Milestone 3 has merged; nothing runs that step before Release.

