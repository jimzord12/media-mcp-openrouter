# Release notes: Release Batch v1-video-submissions

Written by the Release Engineer on 22 December 2026, in [Release Notes Writing](../../../../jz-software-factory/phases/release.md#release-notes-writing), from [the Approved Spec](../spec.md) and the Milestones' entries and evidence (TASK-65, TASK-66, TASK-67).

**Proposed version tag: `v1.1.0`.** The last Release raised the third number because it only fixed a deploy (`v1.0.1`). This batch adds two tools and breaks none, so the second number rises.

**No version is live today,** so the last live version is **none**. `v1.0.0` and `v1.0.1` were tagged and merged, and both were rolled back before they served anything. `v1.1.0` carries their content, so it is again the first version that can go live.

## What changes for a user

### DRAFT-7 (TASK-66, TASK-67): video jobs, in fixture mode

The user is the owner, through one test user, on Claude Android and Claude web.

- **`generate_video` is new.** It takes a prompt, and optionally a model, up to 18 uploaded images, a duration, a resolution, an aspect ratio and audio. On the live service an accepted job is a fixture job: it completes after 5 seconds, makes no video and costs nothing.
- **It asks before it accepts.** Without a duration or a resolution it lists the model's choices and reserves nothing.
- **A retry never makes a second job.** The same request ID with the same inputs returns the same job. With other inputs it is refused.
- **Limits:** one active job per user, five in total. Over a limit, the request is refused and nothing is reserved.
- **Uploaded images are used:** each is read back from private storage and used by the role it was uploaded with. An upload serves one job.
- **`list_video_models` is new.** It lists the models with their durations, resolutions, aspect ratios, audio and image options. It shows no prices.
- **A stored OpenRouter key is needed** to call `generate_video`, even in fixture mode. A fake-format key is enough there.
- **A key cannot be changed while a job is active.** It can again once the fixture job completes.
- **A warning about sound** appears when no audio is asked of a model that may add it.

### DRAFT-16 (TASK-65): the deploy's migrations have the rights they need

No change a user sees. This is the fix of what rolled `v1.0.1` back.

- The migration job connects with its own admin connection string, `MIGRATION_DATABASE_URL`, and then grants the service's ordinary user what it needs. The service cannot create or change tables.
- The connection check before the yes now also proves those rights.

### DRAFT-15 (TASK-65): build images live at least 30 days

No change a user sees. The image a Release was checked on can no longer be deleted by the Release's own later commits.

### Shipped for the first time, from `v1.0.0` and `v1.0.1`

- **From [`v1.0.0`](../../v1-shared-service/release/release-notes.md#what-changes-for-a-user):** the shared service at its public HTTPS address, with a user's MCP token; its nine tools for the account, the OpenRouter key, uploads and the fixture; private upload storage in Backblaze B2; the fixture video through a short-lived signed link; the gated release workflow.
- **From [`v1.0.1`](../../v1-deploy-fix/release/release-notes.md#what-changes-for-a-user):** a deploy that can start from a paused service.

With this batch the service has eleven tools.

## Known limits

### Now

- **The live service is in fake mode:** `generate_video` makes no video and spends nothing.
- **The phone check leaves a fake key** on the owner's own user. It must be replaced by a real one before real mode can work for that user.
- **The connection check does not compare the databases** that `DATABASE_URL` and `MIGRATION_DATABASE_URL` name (decision 23). If they differed, the check could pass and the migrations would go to the wrong one; the service would then not become ready and the deploy would fail.
- **A failed image read is not logged,** so a storage outage and a wrong image length look the same.
- **Any later Batch Branch must hold the new prune rule** (decision 15). On 22 December 2026 no other Batch Branch exists. One cut from `main` before this batch is merged would delete images by the old rule.

### Before real mode is enabled

Real mode is `MEDIA_PROVIDER=openrouter`. DRAFT-8 holds the first two.

- **Nothing ends a real job yet.** A user's first one holds their only slot and blocks key changes, with no end, and its video cannot be retrieved.
- **One request with many large images can need more memory than the instance has** (decision 37). Measured peaks: 174 MiB for 4 images of 4 MiB, 279 MiB for 9, 461 MiB for 16. The instance's plan is `nf-compute-10`, 256 MB.
- **Documented by OpenRouter, not run:** its refusal answers, and a data URL for a last frame or a reference. The one real call sent a first frame and was accepted.
- **No page states a size limit for the request** (U5). One over a limit would be refused with `413`, and the reply explains it.
- **No production default model is chosen.** The defaults are fixture models.

## Not in this version

- Real generation, and a job's progress, download and history.
- Any change to the owner-private Sites Worker.
- An app rate limiter.
- Users other than the owner.

## Every run the deploy's yes covers

Each is a `workflow_dispatch` of `release.yml` on `refs/tags/v1.1.0`, with `expected_commit` the full SHA of the tagged commit. One at a time.

| # | Step | Inputs | Passes when |
|---|---|---|---|
| 1 | Deploy | `mode: deploy`, `checks: basic` | The first read prints `deployment paused`; the migration run ends `SUCCESS`; the service's rollout reaches `COMPLETED` on the new digest; smoke checks 1 to 3 pass |
| 2 | Smoke Proof Walk Run, after [the owner's step 5](owner-steps.md#5-after-the-deploy-users-smoke-token-phone-check) | `mode: smoke`, `checks: full` | All 17 checks pass |
| 3 | The same Step | `mode: restart` | The rollout completes on the same image and `/readyz` answers ready |
| 4 | The same Step | `mode: smoke`, `checks: full`, `persist_from: v1.1.0` | All 17 checks pass; check 10 finds run 2's job |
| 5 | Log Watch | `mode: logs`, `since: <run 1's start>` | `passed`. `errors found` is a failure of the Release. `watch could not run` goes to the Manager |
| 6 | Rollback, only after a listed failure | `mode: pause` | `/healthz` stops answering ([the rollback plan](rollback-plan.md)) |

Run 1 as a command:

```sh
gh api --method POST repos/<owner>/<repo>/actions/workflows/release.yml/dispatches -f ref=refs/tags/v1.1.0 -f 'inputs[mode]=deploy' -f 'inputs[expected_commit]=<tagged commit>' -f 'inputs[checks]=basic'
```

**What they prove for the batch:** M8 by row 3.3 of the checklist and runs 1 and 2; V20 by checks 15 and 16 of run 2 and the phone check.

**Who dispatches:** the Release Engineer, from its cloud session, as in `v1.0.1`. If `Validate the run` refuses on `actor`, the owner does ([step 4](owner-steps.md#4-start-the-production-runs-only-if-the-manager-asks)).

## Release Candidate Examination

**22 December 2026, by the Manager: the Release Candidate is examined, and there is nothing to send back.** Examined in two parts: on `ceb0baa`, before the owner's link, and on `12c5469`, after the connection check.

- **Checked by the Manager on `ceb0baa`:** the push run (51085814261) succeeded and attested `sha256:d81fd5ff…`; the service read paused with 0 instances; the product code is `9aa94d7`'s; `main` merges without a conflict; no other Batch Branch exists.
- **Checked by the Manager on `12c5469`:** the connection check's run, read from Northflank, is `SUCCESS`, from 15:12:24 to 15:12:37 UTC, and no run of the job is active; the service has 0 instances; the commit changes only two of Release's files, and the product code is still `9aa94d7`'s.
- **Taken from the Release Engineer's report:** the check's three printed lines, `connected`, `0 applied` and `migration rights: ok`.
- **Resting on the owner's word:** that the service does not have `MIGRATION_DATABASE_URL`. No agent read the service's environment, because that read could return values.

## Deploy Decision

**Not yet given. It waits for the owner.** What it is decided on is in [the checklist](pre-launch-checklist.md#for-the-deploys-yes-the-danger-tests-and-the-grants-limit).

The Release is paused here since 22 December 2026, while the owner is away. Nothing is deployed, tagged or merged into `main`, and nothing runs on Northflank. To resume:

1. The owner tells the Manager whether `v1.1.0` may be deployed, with the runs listed above and the rollback plan.
2. The Manager writes the yes here, waits for the green push run on that commit, and gives the owner its full SHA to tag ([the owner's step 2](owner-steps.md#2-push-the-tag)).
