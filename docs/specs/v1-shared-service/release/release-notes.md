# Release notes: Release Batch v1-shared-service

Written by the Release Engineer on 11 December 2026, in [Release Notes Writing](../../../../jz-software-factory/phases/release.md#release-notes-writing), from [the Approved Spec](../spec.md) and the summaries on the Milestones' backlog entries (TASK-23, TASK-24, TASK-25).

**Proposed version tag: `v1.0.0`.** This is the shared service's first Release. No version is live today, so the last live version is **none**.

## What changes for a user

### DRAFT-12 (TASK-15): the shared service goes live, in fixture mode

The users are the owner alone, through one test user, on Claude Android and Claude web.

- **The shared service is reachable for the first time,** on Northflank at its public HTTPS address. Claude connects straight to `https://<service host>/mcp`, with a user's MCP token as the API key.
- **It runs in fixture mode** (`MEDIA_PROVIDER=fake`). It makes no OpenRouter call and costs nothing per request. It does **not** accept generate-video jobs: `generate_video` arrives with DRAFT-7, in a later batch.
- **The nine tools that exist today** are live: `get_service_info`, `get_account`, `get_openrouter_key_status`, `set_openrouter_key`, `replace_openrouter_key`, `clear_openrouter_key`, `create_upload_link`, `inspect_upload`, `mobile_fixture`.
- **Uploads are stored privately in Backblaze B2.** `get_service_info` now reports `upload_storage: "s3"` beside `provider_mode`. An image uploaded through an upload link is written to the private bucket, and `inspect_upload` sees its size and type. Reading an upload's bytes back is not used yet; it arrives with DRAFT-7.
- **The fixture video plays** through a short-lived signed link, with byte ranges.
- **A `mobile_fixture` job saved before a restart or a deploy is still found after it.** The data lives in the private PostgreSQL addon.
- **Hardening the user does not see:**
  - In production the database connection is always TLS with full verification.
  - The service refuses to start in production without its storage settings, so uploads are never kept only in memory.
  - `/readyz` no longer gives a reason in its public answer.
  - The image's base layers are pinned by digest.

### DRAFT-11 (TASK-13): the gated release pipeline

No change a user sees. For the owner:

- **Every push to a Batch Branch** runs the whole CI first. Only then is the service image built, pushed to GHCR as `build-<commit SHA>`, attested and verified.
- **Only a dispatch on a version tag deploys,** started by an actor on `RELEASE_ACTORS`, and only for the commit given as `expected_commit`, which must be on `main`.
- **The modes:** deploy, rollback, pause, restart, a smoke-only run and a log watch. Each writes a short summary that holds no secret, URL or log text.

## Not in this version

- Generate-video jobs, real generation and its cost.
- Reading an upload back from B2.
- Any change to the owner-private Sites Worker.
- An app rate limiter (assumption 12).

## Every run the deploy's yes covers

Each run is a `workflow_dispatch` of `.github/workflows/release.yml` on the full ref `refs/tags/v1.0.0`, with `expected_commit` the full SHA of the tagged commit. One at a time: each waits for the one before it. The production `build` job builds the image again from the tag, attests it against `refs/tags/v1.0.0` and verifies it, and the deploy uses that image by its digest.

| # | Step | Inputs | Passes when |
|---|---|---|---|
| 1 | Deploy | `mode: deploy`, `checks: basic` | The migration job applies the six migrations, the service runs the new digest, its rollout completes, and smoke checks 1 to 3 pass |
| 2 | Smoke Proof Walk Run, after the owner has created the users, entered `SMOKE_MCP_TOKEN` and run the phone check | `mode: smoke`, `checks: full` | All eleven smoke checks pass |
| 3 | Smoke Proof Walk Run | `mode: restart` | The rollout completes on the same image and `/readyz` answers ready |
| 4 | Smoke Proof Walk Run | `mode: smoke`, `checks: full`, `persist_from: v1.0.0` | All eleven checks pass, check 10 finding run 2's persistence job |
| 5 | Log Watch | `mode: logs`, `since: <run 1's start>` | `passed`. `errors found` is a failure of the Release. `watch could not run` goes to the Manager |
| 6 | Rollback, only after a listed failure | `mode: pause`, on `v1.0.0` | `/healthz` stops answering ([the rollback plan](rollback-plan.md)) |

The form of each dispatch (the run 1 example):

```sh
gh api --method POST repos/<owner>/<repo>/actions/workflows/release.yml/dispatches -f ref=refs/tags/v1.0.0 -f 'inputs[mode]=deploy' -f 'inputs[expected_commit]=<tagged commit>' -f 'inputs[checks]=basic'
```

**Who dispatches.** The Release Engineer, from its cloud session. That session acts as the owner's GitHub user, as [the P14 record](../p14/record.md) shows for its owner-identity dispatch. So it passes `RELEASE_ACTORS` if that variable holds the owner's user alone, as the runbook says. A cloud session cannot read the variable (Pre-launch row 3.2). If `Validate the run` refuses on `actor`, the owner starts the same dispatches from the owner's machine.

## The owner's steps in this Release

1. **Pre-launch Checklist:** the open rows of item 3 ([the checklist](pre-launch-checklist.md#item-3-every-configuration-value-and-secret-is-set-for-the-live-service)), in order, ending with the Environment's secrets.
2. **Deploy Decision:** the yes. The checklist shows this deploy is dangerous under the Deploy Grant, so the yes is the owner's.
3. **Version Tagging:** pushing `v1.0.0` on the tagged commit from the owner's machine. A cloud session cannot push a tag.
4. **Batch Branch Merge:** merging `batch/v1-shared-service` into `main` by hand, after the yes and the tag.
5. **Smoke Proof Walk Run** (D-1), after run 1:
   - create the owner's user and the smoke user (label `smoke`);
   - enter `SMOKE_MCP_TOKEN`;
   - run the phone check (L7);
   - read the Northflank spend (L8).

## Release Candidate Examination

**Examined, nothing to send back** (Manager, 11 December 2026, at `a4cd8f2`).

- The Release Candidate is the batch branch as cut at `58cb247`. Every commit after it touches only this folder.
- The Manager re-ran the sync check and the link check. Both passed. The Release Engineer's full checks were green: root 2155/2155, shared unit 937/937, integration 198/198, lint, typecheck, build and the push checks.
- The Pre-launch Checklist is complete, every row passed. The image is the verified `build-<SHA>` digest, attested on the batch branch.
- These notes and the [rollback plan](rollback-plan.md) match the runs the deploy will make. The rollback is `mode: pause` on `v1.0.0`.

## Deploy Decision

**The owner's yes for `v1.0.0`**, 11 December 2026, in the Manager's session.

- The deploy is dangerous by the third test (new paid resources, secrets and account settings) and by the grant's limit on money ([the checklist's table](pre-launch-checklist.md#for-the-deploys-yes-the-danger-tests-and-the-grants-limit)), so the yes is the owner's, not the Manager's.
- Spend the owner weighed: the service and the database are expected to stay inside the free plan's monthly allowance (an estimate of a few USD of resources against a 20 USD allowance), so the expected bill is zero. The worst case is held by the low-balance card that [NORTHFLANK-AND-B2.md](../../../NORTHFLANK-AND-B2.md#spend-and-caps) records. The owner reads the real spend in L8.
