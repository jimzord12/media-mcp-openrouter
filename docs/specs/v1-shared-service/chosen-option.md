# Chosen Option: Release Batch v1-shared-service

Written by the Solutions Architect on 7 December 2026, from Technical Options. It holds the [Statement of Intent](statement-of-intent.md) by reference: that file, with the owner's yes, the product option the owner picked (A, Generate and browse: `generate_video` and `list_video_models` both live) and the rejected options with their reasons, is part of this Chosen Option and is not repeated here. The Draft Spec carries all of it forward.

## Decided before this batch

The [V1 specification](../../V1-SPEC.md) already settles every Stack Choice category this batch meets. None is reopened.

| Category | Decision | Where |
|---|---|---|
| Language, runtime, schema, storage, testing | Node 26, TypeScript strict, Zod 4, PostgreSQL 18 with Drizzle, Vitest | V1 spec, Decision 7 |
| Communication style | MCP over HTTPS, the `x-api-key` header | V1 spec, Decisions 2 and 7 |
| Hosting and deployment target | One `media-mcp` service on Northflank; migrations in a private in-project job; GitHub Actions | V1 spec, Decision 13 and section 5 |
| OpenRouter HTTP access | The project's own fetch client, not `@openrouter/sdk` | [Decision record 0001](../../decisions/0001-openrouter-http-client.md) |

## Stack Choice: how a tested commit reaches Northflank

**Decided by the owner on 7 December 2026: A.** The owner said "I choose A" in the Manager's session, and the Manager relayed it to the Solutions Architect.

| Option | What it is | Why |
|---|---|---|
| **A. Actions builds, Northflank runs it (chosen)** | After the checks pass, GitHub Actions builds the image once and pushes it to GitHub's container registry (GHCR) as a public image. The deploy job then runs the migration job on that exact image (by digest), waits for it to succeed, points the `media-mcp` service at the same digest, waits for the rollout, and runs the smoke tests | The image that runs is the one CI tested, as the V1 spec's "release image tied to the tested commit" asks. The build uses the public repository's free Actions minutes |
| B. Northflank builds the commit (not taken) | Actions asks Northflank to build the tested commit through its GitHub link, then runs the job and deploys | A second build of the same source, not the tested artifact, and it spends Northflank build resources the free plan may not cover |

Both options need one Northflank API token, stored as a GitHub Environment secret and entered by the owner.

### What Northflank's API offers for A

Read from Northflank's documentation on 7 December 2026. Each deploy run makes its read calls first and stops before any change if one answers unexpectedly (the spec's P4 and P9, changed after Spec Review Round 2, F1: no separate preflight). Pause, resume, restart, logs and metrics calls were read from the same docs on 7 December 2026 and are in the spec's section 4.1.

- **Base and auth:** `https://api.northflank.com/v1/`, `Authorization: Bearer <token>`.
- **Point the service at an image:** `PATCH /v1/projects/{projectId}/services/deployment/{serviceId}` with `deployment.external.imagePath` set to `ghcr.io/<owner>/<repo>@sha256:<digest>`. A private image would need saved registry credentials; a public one is expected to need none (inferred from the docs, not stated).
- **Run the migration job on the same image:** `POST /v1/projects/{projectId}/jobs/{jobId}/runs`, with a per-run `deployment.external.imagePath` and a `docker` override (`configType: customCommand`) for `node dist/db/migrate.js`. Poll `GET .../jobs/{jobId}/runs/{runId}` until `status` is `SUCCESS` or `FAILED`.
- **Rollout:** `GET /v1/projects/{projectId}/services/{serviceId}`: `data.status.deployment.status` reaches `COMPLETED` or `FAILED`.
- **Tokens** take a team role, not a per-project scope: the narrowest token is one with a role limited to what the deploy needs. Creating that role and token is the owner's.
- **Free plan (Developer Sandbox):** 2 services, 2 jobs, 1 addon; a free job allows one active run at a time.
- **Official action:** `northflank/deploy-to-northflank@v1` updates a service or job's image, but does not run a job or wait for it.

## Library Choices

Decided by the Solutions Architect, each with its reason.

| Choice | Decision | Reason |
|---|---|---|
| How the workflow calls Northflank | A small Node script in the repository (`scripts/northflank-deploy.mjs`) that calls the REST API with Node's own `fetch`, tested with `node --test` against a mocked API; not the `deploy-to-northflank` action or `@northflank/cli` | The deploy needs three calls the action does not cover (run a job, poll it, wait for rollout). The token then passes through no third-party code, the calls are few and documented, and a Node script can be tested where a `curl` script cannot |
| What starts a deploy | `workflow_dispatch` of the release workflow with a version tag whose commit is on `main`, run by the Release Engineer in Release's Deploy or Rollback Step. No push deploys (changed after Spec Review Round 1, R3: `main` also receives records, Machinery changes and reverts) | A deploy is tied to the tagged commit Release approved, as the factory's Deploy Step says |
| Deploy gate | A GitHub Environment (`production`) that only version tags may use, with no required reviewer. Who gives the yes is the spec's section 1: the owner's Deploy Approval until the Machinery change lands | The owner's answer to the Assumptions Check (#9), and the factory's Release |
| No overlapping releases | A workflow `concurrency` group for the release, never cancelled in progress; CI's own group made distinct from it | A second release waits instead of interleaving migrations |
| Image registry | GHCR, a public package of this public repository, pushed with the workflow's own `GITHUB_TOKEN` (`packages: write` in the build job only) | No extra account or secret; the image holds no secret; Northflank pulls it without credentials |
| Image identity | Referenced by digest, never by a moving tag; also tagged with the commit SHA for people | The digest pins the exact tested bytes |
