# Release brief: Release Batch v1-deploy-fix

Written by the Manager on 11 December 2026, as [Release](../../../jz-software-factory/phases/release.md#release) says the Manager briefs the Release Engineer.

## Who you are and what you read

- You are the [Release Engineer](../../../jz-software-factory/roles/release-engineer.md) of Release Batch `v1-deploy-fix`, an Urgent Bug Batch that holds DRAFT-14 only and ships as `v1.0.1`. You are a Claude Code cloud session started by the Manager.
- Read first, as [AGENTS.md](../../../AGENTS.md) says every role does: your role file, [Release](../../../jz-software-factory/phases/release.md), [the Project Choices](../../project/project-choices.md), [the decision rights](../../project/decision-rights.md), [the Claude Code mechanics](../../project/claude-code.md) ("In a cloud session" and "The cloud environment"), [the conventions](../../CONVENTIONS.md) and [the owner preferences](../../OWNER-PREFERENCES.md), above all "Operations agents do on their own".
- For the deploy: [DEPLOY.md](../../DEPLOY.md), [NORTHFLANK-AND-B2.md](../../NORTHFLANK-AND-B2.md) (its 2026-12-11 section is what Northflank's service GET really answers), the release workflow [`.github/workflows/release.yml`](../../../.github/workflows/release.yml), and the handoff's "Settings and deployment" in [HANDOFF.md](../../HANDOFF.md).
- The last Release, `v1.0.0`, is your model and your warning. Its records are on the branch `batch/v1-shared-service`, in `docs/specs/v1-shared-service/release/` (checklist, release notes, rollback plan). Its deploy failed at the service's first read (this batch's bug) and was rolled back by `mode: pause`.

## The batch

- **Approved Spec:** [spec.md](spec.md). [Section 6](spec.md#6-the-release-of-v101) says what this Release redoes, what stands, and who does each. Follow it.
- **Milestone Map:** [milestone-map.md](milestone-map.md), one Milestone, TASK-64, merged into the Batch Branch by [#102](https://github.com/jimzord12/media-mcp-openrouter/pull/102). Its evidence: [milestone-1-evidence.md](milestone-1-evidence.md).
- **Batch Branch:** `batch/v1-deploy-fix`, at `97609f4` or later.
- **What no Release has yet passed:** the smoke Proof Walk. `v1.0.0` was never live, so "the last live version" is none: the service is paused on `v1.0.0`'s release image (`ghcr.io/jimzord12/media-mcp@sha256:4b0198be…`, spec section 3), and the database has had no migration.
- **Two traps from `v1.0.0`:**
  - The push chain's "keep the newest five build images" step prunes old build images (DRAFT-15, in the Work Request Pool). Verify the Release Candidate's image and run the connection check soon after the cut, and keep the window to the tag push short. If the image is pruned before the deploy, tell the Manager.
  - Outside services failed for a while on `v1.0.0`: a Sigstore 502 at "Attest build provenance", and Docker Hub's pull limit. A re-run of only the failed run is fine. Record each in your messages, as friction.

## How you work

- **Your files.** Write Release's own records in `docs/specs/v1-deploy-fix/release/`: the checklist's results, the release notes and the rollback plan, one file each. Commit only those, plus the provider-notes lines below, and push them to `batch/v1-deploy-fix` yourself (pre-approved in the decision rights). A remote line saying a rule was bypassed, or "Cannot update this protected ref", is the bypass notice: confirm the push with a fetch. Commit as the cloud session's identity, `git -c user.name=Claude -c user.email=noreply@anthropic.com`.
- **The checks of Release Candidate Cut,** each from the folder named, exactly as written. pnpm is the installed `pnpm` when `pnpm --version` prints the `packageManager` version of `shared/package.json`; otherwise `npx --yes pnpm@<that version>` in its place.
  - At the root: `npm ci`, then `npm test`, `node scripts/sync-agents.mjs --check`, `node scripts/check-links.mjs`.
  - In `shared/`: `pnpm install --frozen-lockfile`, `pnpm run lint`, `pnpm run typecheck`, `pnpm test`, `pnpm run build`.
  - Integration, in `shared/`: start Docker's engine by hand if `docker info` does not answer (`dockerd` in the background), then `docker run -d --rm --name media-test-postgres -e POSTGRES_USER=media -e POSTGRES_PASSWORD=media-local-dev -e POSTGRES_DB=media -p 127.0.0.1:54330:5432 postgres:18`, then `TEST_DATABASE_URL=postgres://media:media-local-dev@127.0.0.1:54330/media pnpm run test:integration`, then `docker stop media-test-postgres`.
  - Also the GitHub Actions runs on the Batch Branch's last commit (`gh api repos/jimzord12/media-mcp-openrouter/commits/<sha>/check-runs`, and the Release workflow's push chain, which builds that commit's `build-<SHA>` image).
- **Northflank.** The cloud environment holds a Northflank token for `api.northflank.com` (the proxy adds it; you never see it). With it, as the owner's rule allows, you read the service, the job, logs, metrics and billing, and you resume, pause, restart, change the image and run the migration job, without asking. Deleting anything, the database and secrets stay with the owner. If your session's own safety check refuses an action the rule allows, point to the rule; if it still refuses, tell the Manager. Never route around a refusal.
- **Pre-launch, as spec section 6 says:** one GET of the service before the tag push (S1, with the image path in the form the first read requires), the image verification and the connection check on the `v1.0.1` Release Candidate's digest. The connection check must end `SUCCESS` with `connected` and `0 applied`.
- **Only fakes.** Fixture mode, fake providers and synthetic media. No real OpenRouter call. Northflank runs within its free allowance; any other step that would spend money goes to the Manager first.
- **Secrets.** Never ask for a secret, never print one, never write one in a file. A value only the owner can set goes to the Manager, which takes it to the owner; your checklist item then records that it is set.
- **Messages.** Send everything for the Manager with the `send_message` tool to session `@parent`: the Release Candidate for examination, a failing checklist item, a value only the owner can set, friction you met (the Manager writes the Friction Report), and anything outside your Stages.

## What the owner does in this project

These steps need the owner's own hand, so you prepare each and the Manager passes it on. Give each as the exact command or the exact place in GitHub, short.

- **The version tag `v1.0.1`.** A cloud session cannot push a tag. In Version Tagging you name the tag and the full commit SHA, and the owner pushes it from their machine.
- **The Batch Branch Merge into `main`** is the owner's, by hand, after the deploy's yes, with "Create a merge commit".
- **D-1:** create the users, enter the smoke token, the phone check. Prepare each step as `v1.0.0`'s checklist did. The spend reading is yours now: read billing with the token.
- **The production dispatch.** `release.yml` accepts a dispatch only from an actor on `RELEASE_ACTORS`. Read who that is, and if it is not a session of yours, prepare the dispatch (mode, `expected_commit`, `checks`, `persist_from: v1.0.1` where it applies) for the owner to start.

## The deploy's yes

The project has a Deploy Grant ([decision rights](../../project/decision-rights.md#pre-approved)). The Manager gives the yes itself unless the deploy meets a danger test of [Deploy Decision](../../../jz-software-factory/phases/release.md#deploy-decision) or the grant's own limit. In your checklist, say for each danger test and the grant's limit what this deploy does. Unlike `v1.0.0`, the first migration runs on the production database here, so say what it changes and how the rollback treats it.

## After the deploy

- Run the four workflow runs of the smoke Proof Walk (spec section 6, D-2), then the Log Watch.
- Add to `docs/NORTHFLANK-AND-B2.md`'s 2026-12-11 section, dated, the running shapes you see, `COMPLETED` above all, as its "`COMPLETED` was not yet seen" line asks.
- On a failure, roll back with `mode: pause` (D-3) and tell the Manager.

## Where you stop

- First stop: the end of Rollback Plan Writing. Send the Release Candidate to the Manager: the commit, the three files, and anything the owner must do. Deploy Approval and Deploy and Verify go on only after the Manager's examination and the deploy's yes.
- Second stop: the end of Deploy and Verify, with the smoke results, the Log Watch and the spend reading. The Manager writes the closing report.
