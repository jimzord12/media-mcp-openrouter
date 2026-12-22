# Release brief: Release Batch v1-video-submissions

Written by the Manager on 22 December 2026, as [Release](../../../jz-software-factory/phases/release.md#release) says the Manager briefs the Release Engineer.

## Who you are and what you read

- You are the [Release Engineer](../../../jz-software-factory/roles/release-engineer.md) of Release Batch `v1-video-submissions` (DRAFT-7, DRAFT-15 and DRAFT-16). Your profile is `.claude/agents/release-engineer.md`. You are a Claude Code cloud session started by the Manager, and Linux with bash.
- Read first, as [AGENTS.md](../../../AGENTS.md) says every role does: your role file, your profile, [Release](../../../jz-software-factory/phases/release.md), [the Project Choices](../../project/project-choices.md), [the decision rights](../../project/decision-rights.md), [the Claude Code mechanics](../../project/claude-code.md) ("In a cloud session"), [the conventions](../../CONVENTIONS.md), and [the owner preferences](../../OWNER-PREFERENCES.md), above all "Operations agents do on their own".
- For the deploy: [DEPLOY.md](../../DEPLOY.md), [NORTHFLANK-AND-B2.md](../../NORTHFLANK-AND-B2.md) and [`release.yml`](../../../.github/workflows/release.yml).
- The last Release, `v1.0.1`, is your model and your warning: [its checklist](../v1-deploy-fix/release/pre-launch-checklist.md), [release notes](../v1-deploy-fix/release/release-notes.md) and [rollback plan](../v1-deploy-fix/release/rollback-plan.md). Its migration job failed (DRAFT-16, fixed in this batch), and it was rolled back by a pause.

## The batch

- **Approved Spec:** [spec.md](spec.md). [Section 4.5](spec.md#45-release-of-this-batch) says what this Release redoes, in which order, and who does each. Follow it.
- **Milestone Map:** [milestone-map.md](milestone-map.md): TASK-65 (#111), TASK-66 (#116) and TASK-67 (#126), all merged. Their evidence: [1](milestone-1-evidence.md), [2](milestone-2-evidence.md), [3](milestone-3-evidence.md). The two criteria left for Release are M8 and V20.
- **Batch Branch:** `batch/v1-video-submissions`, at the merge of this brief or later. The product code is `9aa94d7`'s; every later commit changes records.
- **The Pit Stops:** all three ended ([the log](../../machinery-friction-inbox/pit-stop-log.md), lines 4 to 6). Line 6 ran no Repair, by the owner's agreement (decision 32).
- **No version is live.** `v1.0.0` and `v1.0.1` were both rolled back, so the service is paused, the database has had no migration, and the last live version is **none**. Item 5 of the checklist passes because this batch carries the fix of what rolled `v1.0.1` back. The release notes, the rollback plan and the smoke Proof Walk therefore cover those two versions' work as well.
- **`main` is ahead by records and drafts only.** Confirm it holds no Release that the Batch Branch lacks.

## Where you stop

**The first stop is the end of Rollback Plan Writing, without the owner's hands.** The owner agreed on 22 December 2026 that the Release is prepared as far as it goes without the owner, and no further. So in this run:

- **You do:** the Release Candidate Cut; checklist items 1, 2, 4 and 5; of item 3, everything that can be read or checked without the owner's link; the release notes; the rollback plan.
- **You do not:** ask the owner for anything, resume the service, run the migration job with its own command, push a tag, dispatch the Release workflow, or merge anything.
- **The connection check waits for the owner's link.** It must print three lines, `connected`, `0 applied` and `migration rights: ok`, which needs `MIGRATION_DATABASE_URL` linked to the job (DEPLOY.md, "Database and secrets"). Leave its row open, with the exact call prepared: the per-run override, the image by the verified digest, `node dist/db/migrate.js --check`. Do not run it before the link: it can only fail.

Send the Release Candidate to the Manager then, with what waits for the owner. The Manager examines it. The rest runs only after the Manager tells you so.

## What the owner will do

Prepare each of these as the exact clicks or the exact command, short, in the order they must happen, in a file `docs/specs/v1-video-submissions/release/owner-steps.md`. For each: what it unblocks, and what the owner tells the Manager afterwards, never a value. Check each against what the runbook, the workflow and the services say today.

1. Link `MIGRATION_DATABASE_URL` to the job `media-mcp-migrate` alone (spec 4.4, DEPLOY.md).
2. Push the version tag, on the full commit SHA the Manager gives after the deploy's yes.
3. Merge the Batch Branch into `main`, with "Create a merge commit".
4. Start the production dispatches, if `RELEASE_ACTORS` does not hold an actor of yours, and approve the `production` Environment if it asks. A cloud session cannot read Actions variables: say what you could not read.
5. After the deploy: create the two users, enter `SMOKE_MCP_TOKEN` as the Environment's secret, and do the phone check with its three new steps.

Say which of these stand already from the earlier Releases, and which you could not confirm.

## How you work

- **Your files.** Write Release's records in `docs/specs/v1-video-submissions/release/`: the checklist's results, the release notes, the rollback plan and the owner's steps, one file each, with the Edit and Write tools. Commit only those, as `Claude <noreply@anthropic.com>`, and push them to the Batch Branch yourself (pre-approved in the decision rights). Read each commit for anything secret or private first. If a push is refused, use a branch and a pull request into the Batch Branch, and tell the Manager.
- **No model identifier** goes in a pushed file.
- **The checks of Release Candidate Cut,** each from the folder named, exactly as written, with the installed `pnpm` when `pnpm --version` prints 12.25.1:
  - At the root: `npm ci`, `npm test`, `node scripts/sync-agents.mjs --check`, `node scripts/check-links.mjs`.
  - In `shared/`: `pnpm install --frozen-lockfile`, `pnpm run lint`, `pnpm run typecheck`, `pnpm test`, `pnpm run build`.
  - Integration, in `shared/`: start PostgreSQL 18 as [the mechanics](../../project/claude-code.md#in-a-cloud-session) say, with the mirror when Docker Hub refuses, then `TEST_DATABASE_URL=postgres://media:media-local-dev@127.0.0.1:54330/media pnpm run test:integration`.
  - The three Proof Walks beside this brief, with the same `TEST_DATABASE_URL`.
  - The GitHub Actions runs on the last commit: `check-runs`, and the Release workflow's push chain, which builds and attests that commit's image. Its prune step now keeps every build image younger than 30 days: check in its output that it did.
- **The image.** Verify the Release Candidate's image as [the runbook](../../DEPLOY.md#verify-the-release-candidates-image) says, or by the push run's own `Verify attestation` step, as `v1.0.1`'s row 3.2 did. This is also the only check of the image build this batch gets.
- **The Compose smoke test** cannot run in a cloud session. Record it as not run, and why.
- **Northflank.** The cloud environment adds a token for `api.northflank.com`. In this run you only read with it: the service, the job, their runs. If your session's safety check refuses an action, do not route around it: tell the Manager.
- **OpenRouter: nothing.** This environment's proxy adds a real, paid key to every request to `openrouter.ai`. Send that host nothing.
- **Secrets.** Never ask for one, print one or write one in a file. A value only the owner can set goes to the Manager.
- **The smoke script's Node.** The deploy jobs run `shared/scripts/smoke-live.mjs` on the runner's own Node, with no `setup-node`. It has been run on Node 26 and, by the Manager, on Node 22, never on Node 20. Find which Node `ubuntu-latest` has today, from a finished run's log if one shows it, and record it.
- **The owner's pause rule.** At about 83 to 85 percent of the 7-day usage window the Manager tells you to stop: commit, push, report and wait.

## The release notes

Propose the version tag, by [the rules the last two Releases used](../v1-deploy-fix/release/release-notes.md), with the reason: the batch adds tools. Give the known limits their own section. At least these:

- The live service is in fake mode: `generate_video` makes no video and spends nothing.
- **Before real mode is enabled:** nothing ends a real job yet, so a user's first one holds the only slot and blocks key changes; one request with many large images can need more memory than the instance has (decision 37). DRAFT-8 holds both.
- Documented by OpenRouter, not run: its refusal answers, and a data URL for a last frame or a reference. No page states a size limit for the request (U5).
- The connection check does not compare the databases that `DATABASE_URL` and `MIGRATION_DATABASE_URL` name (decision 23).
- Other open Batch Branches must hold the new prune rule (decision 15, R1-13). Check which exist.

## The deploy's yes

The Manager decides who gives it, after its examination. In your checklist, say for each danger test of [Deploy Decision](../../../jz-software-factory/phases/release.md#deploy-decision), and for the Deploy Grant's own limit, what this deploy does. The first migrations run on the production database, and the job needs a newly linked connection string: say what each means, and how the rollback treats it.

## Messages

Everything for the Manager by `send_message`, `session_id: "@parent"`: the Release Candidate for examination; a failing item; a value only the owner can set; friction you met, which the Manager writes down; and anything outside your Stages.
