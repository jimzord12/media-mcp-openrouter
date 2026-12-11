# Assumptions Check: Release Batch v1-shared-service

Written by the Solutions Architect on 7 December 2026, before Spec Writing, for the owner to correct or confirm. Each line is what the spec will assume unless the owner says otherwise.

**Owner's answer, 7 December 2026:** #2 decided as option D; #9 corrected as written there; every other line confirmed.

**Changed later on 7 December 2026:** DRAFT-7 left the batch (the owner's choice after Spec Review Round 2). Lines 1, 2, 3, 5 and 7 are marked below, as are the changes to 9 and 13 made in Spec Review Round 1. [The spec's section 1](spec.md#1-where-this-comes-from) lists each change with its reason.

## The live service

1. *(Changed: no `generate_video` or `list_video_models` in this batch; DRAFT-7 left. Fixture mode stays.)* **Fixture mode only.** The live service runs with `MEDIA_PROVIDER=fake`. `generate_video` submits to the fake provider; `list_video_models` lists the fake catalog and its fixture defaults. No live call reaches OpenRouter's video API.
2. *(Left the batch with DRAFT-7, 7 December 2026; not asked again.)* **A fixture completer frees the slot (owner's decision, 7 December 2026: option D).** In fixture mode only (`MEDIA_PROVIDER=fake`), a fixture completer marks each fake job completed 5 seconds after it was accepted, which frees its user's slot. It works from the job's timestamp in the database, so a restart does not lose it. The admission code is the same in both modes and only sees the job finish. DRAFT-8's poller replaces the completer later. This changes one line of the Statement of Intent: "The job does not finish yet" becomes "a fake job finishes after 5 seconds; real completion stays in DRAFT-8". Rejected: A, accept slots held for good (one live try per user, the limit never tested live); B, an admin call that frees a slot (more scope, and it bends the no-resubmission rule for real jobs); C, fake jobs take no slot (the limit never tested live, and fake mode behaves differently from real mode).
3. *(The retry and capacity checks left with DRAFT-7; the dedicated smoke user stays.)* **The smoke tests use a dedicated smoke user.** They check that a retry with the same request ID returns the same job, that a second request within 5 seconds gets the clear "at capacity" answer, and that a request after the job completed is accepted.
4. **The smoke user's MCP token** is a secret of the `production` GitHub Environment, entered by the owner. The admin token never goes to GitHub.

## Smoke tests (what "covers only what exists" means)

5. *(Changed: the `generate_video` checks left with DRAFT-7; an admin-boundary check was added. **B2 read is not proven live in this batch**: no tool reads an upload back until DRAFT-7, so it returns with DRAFT-7; B2 write is proven, and the service refuses to start in production without storage settings. The spec's sections 1 and 4.2 say more.)* After each deploy, from GitHub Actions against the public HTTPS address: health and readiness; MCP handshake and the tool list (with `generate_video` and `list_video_models`); a missing or wrong `x-api-key` refused; `get_account`; the OpenRouter key page link; an image upload of a synthetic PNG through the upload page (proves private B2 write and read through the service); the fixture video link plays (byte range answered); `generate_video` with missing duration returns the options and submits nothing; the fixed-ID retry returns the same job.
6. **TLS to PostgreSQL** is proven by the service refusing a production `DATABASE_URL` without TLS (see 11) and by readiness passing.
7. *(The job half left with DRAFT-7. What stays: a `mobile_fixture` job saved before a restart or deploy is found after it, smoke check 10.)* **Restart check:** the deploy itself restarts the service; the smoke test then finds the smoke user's earlier job and upload still there, and a fake job accepted before the restart is completed after it. **Narrowed by the owner on 7 December 2026 (option A), after Spec Review Round 1 (R14):** the live check proves that an earlier job is still there and completed; completion across a restart is proven by the integration tests (spec A9, A13).
8. **Not checked live:** real job completion, real playback, storage reclamation, B2 version deletion by the service (TASK-14 proved it by hand), cost of real generation.

## The pipeline

9. *(Changed in Spec Review Round 1, R3: only `workflow_dispatch` on a version tag deploys, and the `production` Environment admits only version tags; no push to `main` deploys. The Manager's yes waits for a Machinery change; until then the owner's Deploy Approval holds. See the spec's section 1.)* **The Manager approves the deploy, not the owner (owner's correction, 7 December 2026).** The owner: "the Manager is authorized to deploy without my permission. Only if it judges that something is dangerous should it bother me." The deploy starts on a push to `main`, which is the Manager's merge of the Batch Branch. The `production` GitHub Environment only lets `main` deploy, and has no required reviewer. A manual run (`workflow_dispatch`) of the same workflow, from `main` only, is allowed for a redeploy. The Manager brings a deploy to the owner first when it judges it dangerous. This changes one success line of the Statement of Intent: "The deploy ran only after the owner's yes" becomes "after the Manager's yes".
10. **The populated-migration check already exists** (`shared/tests/integration/database.spec.ts`, run by CI). TASK-13 adds the image build, the gate, the migration job run and the deploy; it does not rewrite the checks.

## Deployment hardening (the TASK-14 notes left these to TASK-15)

11. **In scope:** refuse a production `DATABASE_URL` without TLS (with an explicit exception for the local Compose stack); pin the Docker base images by digest; public `/readyz` answers ready or not ready without the reason.
12. **Out of scope:** an app rate limiter on `/mcp` and `/admin`. Tokens are 256-bit, so guessing one is not practical; flooding is load, which the Rigor Level leaves out.

## Owner actions the spec will name

13. *(Changed in Spec Review Round 1, R2 and R3: the secret is `OPENROUTER_KEY_ENCRYPTION_SECRET`, and the `production` Environment admits only version tags. The service is created paused, in the Pre-launch Checklist.)* Before the first deploy, the owner, in Northflank: creates the `media-mcp` service and the migration job (or lets the first Milestone's runbook walk them through it), links the PostgreSQL addon's `DATABASE_URL` to both, attaches the storage secret group to the service only, and enters `ADMIN_BEARER_TOKEN`, `OPENROUTER_KEY_ENCRYPTION_KEY` and `PLAYBACK_SIGNING_SECRET` through a private flow. In GitHub: creates the `production` Environment limited to `main`, and enters the Northflank API token and the smoke user's token there.
14. **The Northflank API token** has a team role limited to what the deploy needs (Northflank has no per-project token scope). The owner creates the role and the token.
15. After the first deploy, the owner records the real monthly cost, as TASK-14's billing decision says.

## Scope

16. TASK-13 and TASK-15 lose their dependencies on TASK-10, 11 and 12, as the Statement of Intent's notes say.
17. The narrow B2 key, real users, and the production default models stay out, as the Statement of Intent says.
