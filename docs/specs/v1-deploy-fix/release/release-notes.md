# Release notes: Release Batch v1-deploy-fix

Written by the Release Engineer on 11 December 2026, in [Release Notes Writing](../../../../jz-software-factory/phases/release.md#release-notes-writing), from [the Approved Spec](../spec.md) and the summary on the Milestone's backlog entry (TASK-64).

**Proposed version tag: `v1.0.1`.** No version is live today, so the last live version is **none**. `v1.0.0` exists as a tag and on `main`, but its deploy failed at the service's first read and was rolled back by `mode: pause` (DRAFT-14), so it never served anything.

**This Release also ships `v1.0.0`'s content.** `v1.0.1` is `v1.0.0` plus this batch's fix, so it is the first version of the shared service that can go live. These notes, [the rollback plan](rollback-plan.md) and the smoke Proof Walk therefore cover `v1.0.0`'s batch as well, as the Pre-launch Checklist's [item 5](pre-launch-checklist.md#item-5-the-last-version-tag-on-main-is-the-live-version) requires.

## What changes for a user

### DRAFT-14 (TASK-64): the deploy reads the service as Northflank reports it

No change a user sees. For the owner:

- **A deploy now starts from the paused service the runbook creates.** `v1.0.0`'s deploy stopped there with `read-service (body)`. The deploy script now reads a paused service (an empty `status` with no instances, or a pause still under way) as paused, prints `read service: HTTP 200, deployment paused`, and goes on: migration, image change, resume, rollout.
- **The same reading is used by every mode that reads the service:** `deploy`, `rollback` and `restart`, and the rollout and restart polls.
- **`restart` refuses a paused service** with `service-state (paused); service not changed`, before it calls anything.
- **The polls wait** through a rollout that has not started yet (`rollout: waiting, <s> s`) or a service with no instance yet (`rollout: paused, <s> s`), within the existing 10-minute (rollout) and 5-minute (restart) limits. Success is still only `COMPLETED` with at least one instance.
- **An unknown answer still stops the run,** now also when `deployment.instances` is missing, negative or not an integer.
- **The output stays fixed words only:** HTTP codes, digests, the four statuses and the two new words `paused` and `waiting`. Nothing from Northflank's free-text fields is printed.

### Shipped for the first time, from `v1.0.0` (DRAFT-12 and DRAFT-11)

Unchanged from [`v1.0.0`'s release notes](../../v1-shared-service/release/release-notes.md#what-changes-for-a-user) (tag `v1.0.0`; the file is on `main`). In brief:

- **The shared service goes live, in fixture mode** (`MEDIA_PROVIDER=fake`), on Northflank at its public HTTPS address. Claude connects straight to `https://<service host>/mcp` with a user's MCP token. No OpenRouter call, no generate-video jobs (those arrive with DRAFT-7).
- **The nine existing tools are live:** `get_service_info`, `get_account`, `get_openrouter_key_status`, `set_openrouter_key`, `replace_openrouter_key`, `clear_openrouter_key`, `create_upload_link`, `inspect_upload`, `mobile_fixture`.
- **Uploads are stored privately in Backblaze B2**; `get_service_info` reports `upload_storage: "s3"`. **The fixture video plays** through a short-lived signed link. **A `mobile_fixture` job survives a restart or a deploy,** kept in the private PostgreSQL addon.
- **Hardening:** database TLS with full verification in production, no start without storage settings, no reason in `/readyz`'s public answer, base images pinned by digest.
- **The gated release pipeline (DRAFT-11):** CI then build, attest and verify on every Batch Branch push; only a dispatch on a version tag, by an actor on `RELEASE_ACTORS`, for an `expected_commit` on `main`, deploys.

## Not in this version

- Generate-video jobs, real generation and its cost.
- Reading an upload back from B2.
- Any change to the owner-private Sites Worker.
- An app rate limiter.
- The pruning of the image the live service or job points to (DRAFT-15, in the Work Request Pool).

## Every run the deploy's yes covers

Each run is a `workflow_dispatch` of `.github/workflows/release.yml` on the full ref `refs/tags/v1.0.1`, with `expected_commit` the full SHA of the tagged commit. One at a time: each waits for the one before it. The production `build` job builds the image again from the tag, attests it against `refs/tags/v1.0.1` and verifies it, and the deploy uses that image by its digest. Until a Release has passed, the runs are those of D-2 ([spec section 6](../spec.md#6-the-release-of-v101)).

| # | Step | Inputs | Passes when |
|---|---|---|---|
| 1 | Deploy | `mode: deploy`, `checks: basic` | The first read prints `deployment paused` (S1); the migration job applies the six migrations; the service runs the new digest; its rollout reaches `COMPLETED`; smoke checks 1 to 3 pass |
| 2 | Smoke Proof Walk Run, after the owner has created the users, entered `SMOKE_MCP_TOKEN` and run the phone check (D-1) | `mode: smoke`, `checks: full` | All eleven smoke checks pass |
| 3 | Smoke Proof Walk Run | `mode: restart` | The first read sees a running service (`COMPLETED`, one instance), the rollout completes on the same image, and `/readyz` answers ready. The first live first read of a running service by `restart` |
| 4 | Smoke Proof Walk Run | `mode: smoke`, `checks: full`, `persist_from: v1.0.1` | All eleven checks pass, check 10 finding run 2's persistence job |
| 5 | Log Watch | `mode: logs`, `since: <run 1's start>` | `passed`. `errors found` is a failure of the Release. `watch could not run` goes to the Manager |
| 6 | Rollback, only after a listed failure | `mode: pause`, on `v1.0.1` | `/healthz` stops answering ([the rollback plan](rollback-plan.md)) |

The form of each dispatch (the run 1 example):

```sh
gh api --method POST repos/<owner>/<repo>/actions/workflows/release.yml/dispatches -f ref=refs/tags/v1.0.1 -f 'inputs[mode]=deploy' -f 'inputs[expected_commit]=<tagged commit>' -f 'inputs[checks]=basic'
```

**Who dispatches.** The Release Engineer, from its cloud session. That session acts as the owner's GitHub user (`gh api user` answers the owner's login), the same actor and triggering actor that `v1.0.0`'s deploy run and its pause run had, and both passed `Validate the run`. A cloud session cannot read `RELEASE_ACTORS` itself. If `Validate the run` refuses on `actor`, the owner starts the same dispatches from the owner's machine.

## The owner's steps in this Release

1. **Deploy Decision:** none. The deploy is dangerous by [the checklist's table](pre-launch-checklist.md#for-the-deploys-yes-the-danger-tests-and-the-grants-limit), but for this batch the owner delegated the Deploy Decision to the Manager, as an experiment.
2. **Version Tagging:** pushing `v1.0.1` on the tagged commit from the owner's machine. A cloud session cannot push a tag.
3. **Batch Branch Merge:** merging `batch/v1-deploy-fix` into `main` by hand, with "Create a merge commit", after the yes and the tag.
4. **Smoke Proof Walk Run** (D-1), after run 1: create the owner's user and the smoke user (label `smoke`), enter `SMOKE_MCP_TOKEN`, run the phone check (L7). The spend reading (L8) is the Release Engineer's, with the cloud environment's Northflank token.

## Deploy Decision

**The Manager's yes for `v1.0.1`**, 11 December 2026, on the owner's delegation.

- The deploy is dangerous by the third test (a new secret, `SMOKE_MCP_TOKEN`, and the role right added for the connection check) and by the grant's limit on money ([the checklist's table](pre-launch-checklist.md#for-the-deploys-yes-the-danger-tests-and-the-grants-limit)), so by the project's rules the yes would be the owner's. For this batch the owner, at about 18:15 UTC in the Manager's session, set those rules aside as an experiment and gave the Deploy Decision to the Manager.
- Examined: the Release Candidate `35ac4f2`, whose code is `97609f4` (every later commit holds records only); the checklist complete, with the connection check on the newest verified image ending `SUCCESS`, `connected`, `0 applied`; the release notes and the rollback plan.
- Weighed: the first migration runs on the empty production database, in one transaction, with no live users; a rollback (`mode: pause`) keeps the schema. The spend is the same as the owner weighed for `v1.0.0`: expected inside the free plan's allowance, with the low-balance card as the worst case. The Release Engineer reads the real spend in L8.
