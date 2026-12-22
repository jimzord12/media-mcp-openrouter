# Closing report: Release Batch v1-shared-service

Written on 22 December 2026 by the owner's assistant session, because the batch's Manager never wrote it. The source is that Manager's reply of 22 December 2026, given before its session is archived. The three workflow runs, the tag's commit, pull request #96 and the two costs were checked again on GitHub and in the session records; the rest is the Manager's account.

## Live or rolled back

**Rolled back.** `v1.0.0` (tag on `00dc791`) was deployed on 11 December 2026 on the owner's yes, "Let's deploy version 1.0.0". The batch was merged into `main` by [#96](https://github.com/jimzord12/media-mcp-openrouter/pull/96) as `f089043`. Nothing was ever served, and `main` stayed ahead of the live version.

| Run | What it was | Result |
|---|---|---|
| 48800178892 | The deploy | Failed at "Attest build provenance": the signing service, Sigstore, answered 502 |
| 48800650802 | The deploy, dispatched again | Failed at "Deploy to Northflank" with `read-service (body); service not changed`: a paused service answers status `{}` |
| 48801230665 | The rollback, `mode: pause` | Passed |

After the rollback, at 16:18 UTC, the Release Engineer tried to resume the service and got 404 `nf-external-image-not-found`: the build image it pointed at, `build-5300e66`, had been pruned. The service was then pointed at `v1.0.0`'s own image, resumed for 5 minutes and paused. It stayed in progress and never completed, because no migration had run. The owner approved that resume in the Release Engineer's session.

## The Bug Reports

- **DRAFT-14:** the deploy could not read a paused service. Fixed in Release Batch `v1-deploy-fix`; [its closing report](../v1-deploy-fix/closing-report.md) says how that Release ended.
- **DRAFT-15:** the pruned build image. Taken by Release Batch `v1-video-submissions`.

## State left on Northflank

- The service `media-mcp` is paused, on `v1.0.0`'s image.
- The job `media-mcp-migrate` still points at a pruned image. Each deploy gives the job its image for that run, so this blocks nothing.
- The database has no migration applied.

## Decisions missing from the decision log

Taken in Release on 11 December 2026, after the last row of [the decision log](manager-decisions.md). The options weighed were not recorded, so they stand here and not as rows there.

- Re-run the jobs that failed on Sigstore.
- Accept the push run's own "Verify attestation" step as the proof, because a cloud session cannot reach the attestation hosts.
- Judge the deploy dangerous, so that its yes was the owner's.
- Roll back with `mode: pause`.
- Handle DRAFT-14 as an Urgent Bug Batch. The owner chose this.
- Use the role `media-mcp-operator` and its token, which the owner set up, for `api.northflank.com`.
- Point the service at `v1.0.0`'s image.
- In the `v1.0.1` spec, accept that the deployment status `COMPLETED` had not yet been seen.

## Friction that no report holds

Kept as a list and not as Friction Reports: the owner agreed on 22 December 2026 to log friction and start no Repair, because `jz-factory` is replacing this factory. The Manager's list also named three that the inbox or a later rule already covers, left out here: Docker Hub's refusals, GitHub access in a cloud session, and the PowerShell rule in `CLAUDE.md`.

- A cloud session's clone is shallow, so `git merge-base` with `origin/main` is wrong until `git fetch --unshallow`.
- A Sigstore outage failed at least four push runs from 10:52 UTC on 11 December 2026.
- `gh attestation verify` needs hosts that the cloud environment blocks.
- The notice "Cannot update this protected ref" on an allowed bypass reads like a failure.
- Two sessions pushing to one Batch Branch at the same time need a rebase.
- The Milestone label convention and the `batch:` label disagree.
- The backlog CLI numbered DRAFT-13 without counting the archive.
- Nothing defines when a Bug Report is urgent.
- For a batch of Bug Reports, the Assumptions Check asks the owner technical questions that a test should answer. The Manager rated this the one most worth fixing.
- The owner's preference "Git is the archive" reached [the owner preferences](../../OWNER-PREFERENCES.md#keeping-the-repository-current) in #100 without a Friction Report.

## Still open

- [The owner preferences](../../OWNER-PREFERENCES.md#operations-agents-do-on-their-own) do not name changing the service's image among the operations agents do on their own. Agents did it once. The owner decides whether to add it.
- The Work Request "Map and tidy the repository" was never filed. Its survey is on the branch `drafts/repository-map`.

## Costs

[Agent costs](agent-costs.md), rows S16 and S17, now hold the Release Engineer and the Manager.
