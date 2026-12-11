---
id: DRAFT-14
title: Deploy of v1.0.0 fails on the first read of a paused Northflank service
status: Draft
assignee: []
created_date: '2026-12-11T14:21:16Z'
labels:
  - work-request
  - batch:v1-deploy-fix
dependencies: []
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Bug Report. Request Source: Release, when a Release fails (Release Batch v1-shared-service, version v1.0.0, 11 December 2026). No Size Score yet: Planning gives it one, as the factory's Rollback says.

**What the spec says.** The runbook (`docs/DEPLOY.md`, "Northflank: the role, the token, the job and the service") has the owner create the service `media-mcp` paused at once, before the first deploy. `mode: deploy` is then to read the service, run the migration job, change the image and resume the service (spec 4.1, `mode: deploy`; `scripts/northflank-deploy.mjs`, the deploy mode's header).

**What happened.** The first production deploy stopped at its first Northflank read, before any change. Release workflow run 48800650802 on `refs/tags/v1.0.0` (commit `00dc7913e8472b99ba43820ead293d79b80b74f6`), job 150038910490, step "Deploy to Northflank":

```text
northflank-deploy: failed: read-service (body); service not changed
```

Every earlier job passed: `Validate the run`, `checks`, and `Build release image`, which built, attested and verified the image `sha256:4b0198be70c718ea46a2e5cc4124ed11e494b73a84dd2376eeb069d114bdd36d`. Smoke and Summary were skipped.

**What the line means.** In `scripts/northflank-deploy.mjs`, `readState` → `readService` → `serviceState`: the GET of the service answered HTTP 200 with a JSON object whose `data` is an object, but one of these did not hold:
- `data.deployment.external.imagePath` is a string;
- `data.status.deployment.status` is a string, and one of `DEPLOYMENT_STATUSES` (`PENDING`, `IN_PROGRESS`, `COMPLETED`, `FAILED`).

A wrong image path would have printed `image`, not `body`.

**Likely cause, not yet confirmed.** The service was paused, as the runbook requires, and Northflank reports a paused service's deployment status in a form the script does not accept, or leaves it out. This was the script's first call to the live Northflank API, the risk the Milestone Map named ("Northflank's API shapes come from its docs; first live use is in Release"). Its tests use a mocked API. Only the owner can read the live answer's shape: the service `media-mcp`'s deployment status while paused, in the Northflank dashboard or API.

**What the fix must show.**
- `mode: deploy` accepts the service in the state the runbook leaves it: paused, never deployed by the pipeline.
- `mode: deploy` still refuses an unknown state.
- A test, against a mocked answer of the real paused shape, fails on today's code and passes on the fix.
- Check `mode: restart`'s and `mode: rollback`'s reads of the same fields at the same time.

**The rollback.** By the batch's rollback plan, `mode: pause` on v1.0.0, run 48801230665: passed at 14:20 UTC. The pause call answered HTTP 409, the service already paused. `/healthz` answered 503 twice in a row. Nothing was served before or after.

**State left.** The service is still paused, on the Release Candidate's verified `build-5300e66…` image. No migration ran, so the database still holds `0 applied`. The `production` Environment's secrets, the Northflank job, role and token all stay. The tag `v1.0.0` exists, and `main` holds its commit, so `main` is ahead of the live version, of which there is none. The next Release follows D-1 to D-4 again ([the spec, section 1](../../docs/specs/v1-shared-service/spec.md)), and its connection check should still show `0 applied`.

**Root cause, confirmed on 11 December 2026.** A read-only GET of the service `media-mcp` (one request, with a read-only token) answered HTTP 200 with `data.status` an empty object `{}`: no `deployment` and no `build` under it. `data.deployment.instances` was `0`, and `data.deployment.external.imagePath` held the verified image. No field names the paused state. Northflank's API reference marks `status` as required but `status.deployment` as optional, so an empty `status` is within its documented shape; its sandbox guide waits for `status.deployment.status` to read `COMPLETED` after a resume. So `serviceState()` returns null on a service that is paused and was never rolled out, and `readService()` gives `body`. The same read is in `mode: rollback` (through `readState`) and in `mode: restart` (through `readService`), and the rollout and restart polls use `serviceState()`, where an absent status right after a resume should mean "not yet".
<!-- SECTION:DESCRIPTION:END -->
