# Assumptions Check: Release Batch v1-shared-service

Written by the Solutions Architect on 7 December 2026, before Spec Writing, for the owner to correct or confirm. Each line is what the spec will assume unless the owner says otherwise.

**Owner's answer:** pending.

## The live service

1. **Fixture mode only.** The live service runs with `MEDIA_PROVIDER=fake`. `generate_video` submits to the fake provider; `list_video_models` lists the fake catalog and its fixture defaults. No live call reaches OpenRouter's video API.
2. **An accepted job holds its user's slot until DRAFT-8.** Nothing in this batch finishes a job, so each accepted job keeps its user's one slot (and one of the five global slots) for good. The owner's test user can have one accepted live job; a second request with a new request ID gets the clear "at capacity" answer. A retry with the same request ID still returns the same job. **Needs the owner's decision**; options in the reply.
3. **The smoke tests use a dedicated smoke user** with a fixed request ID. The first deploy creates its one job; every later deploy's retry returns that same job, so smoke runs never use more slots. Live slots in use: at most 2 of 5.
4. **The smoke user's MCP token** is a secret of the `production` GitHub Environment, entered by the owner. The admin token never goes to GitHub.

## Smoke tests (what "covers only what exists" means)

5. After each deploy, from GitHub Actions against the public HTTPS address: health and readiness; MCP handshake and the tool list (with `generate_video` and `list_video_models`); a missing or wrong `x-api-key` refused; `get_account`; the OpenRouter key page link; an image upload of a synthetic PNG through the upload page (proves private B2 write and read through the service); the fixture video link plays (byte range answered); `generate_video` with missing duration returns the options and submits nothing; the fixed-ID retry returns the same job.
6. **TLS to PostgreSQL** is proven by the service refusing a production `DATABASE_URL` without TLS (see 11) and by readiness passing.
7. **Restart check:** the deploy itself restarts the service; the smoke test then finds the smoke user's earlier job and upload still there. No background progress is checked: there is none until DRAFT-8.
8. **Not checked live:** job completion, real playback, storage reclamation, B2 version deletion by the service (TASK-14 proved it by hand), cost of real generation.

## The pipeline

9. **The deploy starts on a push to `main`** (the Batch Branch's merge, which itself follows the factory's Deploy Approval) and then waits in the `production` GitHub Environment for the owner's click. The click is the owner's yes; nothing deploys without it. A manual run (`workflow_dispatch`) of the same workflow is allowed for a redeploy, behind the same gate.
10. **The populated-migration check already exists** (`shared/tests/integration/database.spec.ts`, run by CI). TASK-13 adds the image build, the gate, the migration job run and the deploy; it does not rewrite the checks.

## Deployment hardening (the TASK-14 notes left these to TASK-15)

11. **In scope:** refuse a production `DATABASE_URL` without TLS (with an explicit exception for the local Compose stack); pin the Docker base images by digest; public `/readyz` answers ready or not ready without the reason.
12. **Out of scope:** an app rate limiter on `/mcp` and `/admin`. Tokens are 256-bit, so guessing one is not practical; flooding is load, which the Rigor Level leaves out.

## Owner actions the spec will name

13. Before the first deploy, the owner, in Northflank: creates the `media-mcp` service and the migration job (or lets the first Milestone's runbook walk them through it), links the PostgreSQL addon's `DATABASE_URL` to both, attaches the storage secret group to the service only, and enters `ADMIN_BEARER_TOKEN`, `OPENROUTER_KEY_ENCRYPTION_KEY` and `PLAYBACK_SIGNING_SECRET` through a private flow. In GitHub: creates the `production` Environment with the owner as required reviewer, and enters the Northflank API token and the smoke user's token there.
14. **The Northflank API token** has a team role limited to what the deploy needs (Northflank has no per-project token scope). The owner creates the role and the token.
15. After the first deploy, the owner records the real monthly cost, as TASK-14's billing decision says.

## Scope

16. TASK-13 and TASK-15 lose their dependencies on TASK-10, 11 and 12, as the Statement of Intent's notes say.
17. The narrow B2 key, real users, and the production default models stay out, as the Statement of Intent says.
