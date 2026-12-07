# Milestone Map: Release Batch v1-shared-service

**Status:** Draft Milestone Map, prepared by the Solutions Architect on 7 December 2026 against the Draft Spec at commit 1d98dee, while Spec Approval Round 4 runs. Decomposition starts only once the spec is approved: this draft is then checked against the Approved Spec and corrected where it changed. Not approved.

**Approval:** pending. The approver is the owner (the batch holds Feature Requests).

## 1. Dependency Map

From the Spec and Code Survey: for each section of [the spec](spec.md), what it touches in the code, what it needs first, and what is risky.

| Spec section | Code it touches | Needs first | Risk |
|---|---|---|---|
| 4.1 What starts a run; `validate`; tag ruleset | New `.github/workflows/release.yml` | `ci.yml` gains `workflow_call` | GitHub's tag-ref Environments, `triggering_actor` and dispatch rules are proven only by documentation until a real run; the ruleset is the owner's, in Release |
| 4.1 Checked build on `batch/**` | `release.yml`, `ci.yml` | `workflow_call` | `ci.yml` today triggers on pull requests and pushes to `main` only, with a workflow-level concurrency group; both change |
| 4.1 `mode: deploy`, read calls, summary | New `scripts/northflank-deploy.mjs`, `tests/northflank-deploy.test.mjs` (root; the root `npm test` runs `node --test` after `scripts/build.mjs`) | Nothing in the code | The Northflank API shapes come from the docs; first live use is in Release |
| 4.1 `mode: rollback`, attestation | The deploy script; `release.yml`'s build job (`actions/attest-build-provenance`) | `mode: deploy` (shares the read calls and image change) | `gh attestation verify` flags (`--signer-workflow`, `--source-ref`, `--source-digest`) as documented; the fallback (rebuild from the tag) is in the spec |
| 4.1 `pause`, `restart`, `logs` | The deploy script | `mode: deploy`'s client and output rules | The logs API pages at 1000 lines; pino lines arrive as `stdout F {json}` and must be parsed for `level` only |
| 4.1 CI coexistence | `.github/workflows/ci.yml` (concurrency, `workflow_call`) | none | A wrong group cancels a run on `main`; the Sites Worker job must keep running unchanged |
| 4.2 B2 storage in fixture mode, production refusal, `upload_storage` | `shared/src/config.ts` (storage settings are built today only when `mediaProvider === 'openrouter'`, line 252), `shared/src/uploads/objects.ts` (`createUploadObjectStore` returns the fake store whenever the provider is `fake`, line 277; with OpenRouter and no settings it returns a store that refuses), `shared/src/mcp/server.ts` (`get_service_info`), `shared/compose.yaml` | none | The OpenRouter-mode case without settings must stay a refusing store, not memory (the spec's wording should say so; noted for the Manager); `NODE_ENV` defaults to `production`, so `tests/unit/config.spec.ts`, `provider.spec.ts` and `integration/service.spec.ts` meet the new rule |
| 4.2 TLS rule and pool options | `shared/src/config.ts` (base config), `shared/src/db/client.ts` (`connectDatabase` passes `connectionString` straight to `pg.Pool`) | none | node-postgres lets a parsed URL override explicit `ssl`; the spec strips the parameters to avoid it |
| 4.2 Connection check | `shared/src/db/migrate.ts` (one-shot entry point today: runs migrations, logs `applied`), `client.ts` (`appliedMigrationCount`) | TLS rule (same options) | `appliedMigrationCount` on an empty database, before the migrations table exists, must answer 0, not fail |
| 4.2 Pinned base images | `shared/Dockerfile` (two `FROM node:26-bookworm-slim` lines, plus stage aliases), `shared/scripts/lint.mjs` | none | Stage-alias `FROM base` lines are not images and must not fail the check |
| 4.2 `/readyz` | `shared/src/app.ts` line 81: the reason is in the public body today | none | Low |
| 4.2 Smoke script | New `shared/scripts/smoke-live.mjs`, `shared/tests/integration/smoke-live.spec.ts` | Storage (`upload_storage`), `/readyz` change (checks 1 and 6 assert them) | The spec starts the app in the test process and runs the script as a child; the integration project runs files serially (`fileParallelism: false`) |
| 4.2 Runbook | New `docs/DEPLOY.md` | Every other section (it names their variables and commands) | Must hold no identifier |
| 5 The Release, Step by Step | Release's work, not a Milestone's | Both Milestones | First live use of everything; D-1 to D-3 |
| 6 Criteria P1–P13, L1–L10 | As above | | R criteria are proven in Release |

## 2. Milestones

Two Milestones, one per Work Request. Each fits the Milestone Task Limit of 8 (7 Tasks estimated each in the spec's section 11).

| # | Milestone | Work Request | Spec sections | Criteria | Proof idea | Depends on |
|---|---|---|---|---|---|---|
| 1 | **Release pipeline** | DRAFT-11 (TASK-13) | 4.1 | P1–P13 | A push to the Batch Branch shows the checks running before the build of `build-<SHA>`; `node --test` shows each deploy-script path against the mocked API: the deploy's call order, a failed migration stopping before the service changes, a forged label without attestation refused, the log watch's three endings, and no marker string in any output | none |
| 2 | **Live service** | DRAFT-12 (TASK-15) | 4.2; release.yml's smoke step | L1–L10 | The smoke script, run against the app started locally, passes all eleven checks, and each broken case fails exactly its check; the Compose stack still starts; production config refuses plaintext and in-memory uploads; `--check` reports 0 on an empty database and changes nothing | Milestone 1 (release.yml exists for its smoke step to be wired in) |

**Order.** The pipeline comes first. It holds the batch's least-known parts (GitHub's tag and attestation rules, the deploy script against Northflank's documented API), so a risk that proves real is met before the live-service work. And its push trigger must be on the Batch Branch before Release, because the Pre-launch Checklist needs the Batch Branch's checked `build-<SHA>` image. The live service comes second and wires its smoke script into `release.yml`'s smoke step.

**Every criterion in exactly one Milestone:** P1 to P13 in Milestone 1; L1 to L10 in Milestone 2. The spec's section 5 is this batch's Release, not a Milestone.
