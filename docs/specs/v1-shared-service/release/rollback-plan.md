# Rollback plan: Release Batch v1-shared-service

Written by the Release Engineer on 11 December 2026, in [Rollback Plan Writing](../../../../jz-software-factory/phases/release.md#rollback-plan-writing), from [the spec's Release, Step by Step](../spec.md#5-the-release-of-this-batch-step-by-step-f1-f5-f6) and [the runbook](../../../DEPLOY.md#what-the-release-engineer-dispatches). The deploy's yes for `v1.0.0` covers this plan, so the Release Engineer runs it without asking again.

## The version to go back to

**None.** This is the shared service's first Release. No version has ever been live and no version tag exists, so there is no image to roll back to.

Going back therefore means **restoring the state before the Release: nothing is served.** That is departure D-3 of [the spec](../spec.md#1-where-this-comes-from). Before the deploy, the Northflank service exists only paused (Pre-launch row 3.5). The rollback pauses it again.

`mode: rollback` is not used in this Release. It needs a last live version, and it is used from the first Release after one has passed.

## What triggers a rollback

Any one of these, listed by the Release Engineer:

1. **The deploy fails:** run 1 of [the release notes' runs](release-notes.md#every-run-the-deploys-yes-covers), `mode: deploy`, ends in anything but success. That includes a failed migration, a rollout that does not complete, a failed basic smoke check, or a summary with a fact missing.
2. **A proof of the smoke Proof Walk fails:**
   - run 2, 3 or 4 fails (the two full smoke runs and the restart), or
   - the owner's phone check (L7) fails in any part.
3. **The log watch finds an error the new version causes:** run 5, `mode: logs`, ends `errors found`.

Two endings are not triggers, and go to the Manager instead:

- `watch could not run` from run 5.
- A dispatch that `Validate the run` refuses before any job touches Northflank. For example, a refusal on `actor`: then the owner dispatches the same run.

When unsure whether something is a failure of the Release, it is one: a rollback costs less than a broken live version.

## The steps, in order

1. **Tell the Manager at once** that the rollback starts, with the trigger. The Manager tells the owner. Run no further step of the smoke Proof Walk or the log watch.
2. **Dispatch the pause** on the failed version's tag, with its `expected_commit`, the tagged commit:

   ```sh
   gh api --method POST repos/<owner>/<repo>/actions/workflows/release.yml/dispatches -f ref=refs/tags/v1.0.0 -f 'inputs[mode]=pause' -f 'inputs[expected_commit]=<tagged commit>'
   ```

   If no other run of `release.yml` is going, it starts at once. Otherwise it waits for the one before it, or that run is cancelled first.
3. **Wait for the run's end.** The `Pause` job:
   - pauses the service with no Northflank read before it;
   - passes once two `/healthz` checks in a row, 5 seconds apart, are not answered 200, within 2 minutes of the pause answer.

   A service that is already paused also passes, for example after a deploy that stopped before resuming it.
4. **Write the Bug Report** with Release as its Request Source and the failed run, the failing proof or the error times as its evidence, with no log text, URL or secret. Open a pull request into `main` that holds only its entry. The Manager merges it.
5. **Tell the Manager** that the rollback is done, with the pause run's ID and its result.

## What happens to the data

- **The database schema stays.** The six migrations the deploy applied are not undone. The next Release's migration job finds them applied and applies only newer ones.
- **The rows stay:** the owner's user and the smoke user, if they were created, and the synthetic smoke data: the `smoke-persist-v1_0_0` and `smoke-run-<run ID>` fixture jobs and the smoke upload's record. No live users' data exists.
- **B2 keeps the smoke upload,** a synthetic PNG of a few bytes, until the service's cleanup pass removes it in a later live version.
- **The secrets and settings stay** on Northflank and in the `production` Environment. The paused service serves nothing with them.
- **For the next Release:** the database is no longer empty. Its connection check would print `connected` and `6 applied`, not `0 applied`. That next Release still follows D-1 to D-4, because no Release will have passed ([spec section 1](../spec.md#1-where-this-comes-from)). Its Pre-launch Checklist must expect the six migrations, not an empty database.

## How to tell the rollback worked

- **The `Pause` job ends `success`.** That means its own check saw `/healthz` stop answering 200 twice in a row, from outside the service.
- **Check again:** the Release Engineer reads that run's conclusion with `gh api repos/<owner>/<repo>/actions/runs/<run id>/jobs`, and the `Pause` job's log line that reports the check, which holds no URL.

The rollback is done when the pause passed and the Bug Report is in the Work Request Pool.

## When the rollback itself fails

A `Pause` run that fails, or cannot start, goes to the Manager at once, which takes it to the owner as an escalation. Examples:

- The Northflank token or the service ID in the Environment is wrong.
- `/healthz` keeps answering 200.
- `Validate the run` refuses.

The owner then pauses the service `media-mcp` in the Northflank dashboard, and the owner decides what happens next.
