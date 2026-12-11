# Release brief: Release Batch v1-shared-service

Written by the Manager on 11 December 2026, as [Release](../../../jz-software-factory/phases/release.md#release) says the Manager briefs the Release Engineer.

## Who you are and what you read

- You are the [Release Engineer](../../../jz-software-factory/roles/release-engineer.md) of Release Batch `v1-shared-service`, a Claude Code cloud session started by the Manager.
- Read first, as [AGENTS.md](../../../AGENTS.md) says every role does: your role file, [Release](../../../jz-software-factory/phases/release.md), [the Project Choices](../../project/project-choices.md), [the decision rights](../../project/decision-rights.md), [the Claude Code mechanics](../../project/claude-code.md) ("In a cloud session" and "The cloud environment") and [the conventions](../../CONVENTIONS.md).
- For the deploy: [DEPLOY.md](../../DEPLOY.md), [NORTHFLANK-AND-B2.md](../../NORTHFLANK-AND-B2.md), the release workflow [`.github/workflows/release.yml`](../../../.github/workflows/release.yml), and the handoff's "Settings and deployment" in [HANDOFF.md](../../HANDOFF.md).

## The batch

- **Approved Spec:** [spec.md](spec.md). **Milestone Map:** [milestone-map.md](milestone-map.md). Each Milestone's entry is in the project's backlog (`backlog task list --plain`).
- **Batch Branch:** `batch/v1-shared-service`. Every Milestone is merged into it and the Pit Stop after the last one has ended (`docs/machinery-friction-inbox/pit-stop-log.md`). The batch's Work Requests are DRAFT-11 (TASK-13, the gated CI workflow) and DRAFT-12 (TASK-15, the first deploy of the shared service in fixture mode).
- This is the shared service's first Release. Say in the checklist, the release notes and the rollback plan what "the last live version" is when no version of the shared service is live yet.

## How you work

- **Your files.** Write Release's own records in `docs/specs/v1-shared-service/release/`: the checklist's results, the release notes and the rollback plan, one file each. Commit only those files after Release Candidate Cut, and push them to `batch/v1-shared-service` yourself (pre-approved in the decision rights). A remote line saying a rule was bypassed is expected. Commit as the cloud session's identity, `Claude <noreply@anthropic.com>`.
- **The checks of Release Candidate Cut,** each from the folder named, exactly as written. pnpm is the installed `pnpm` when `pnpm --version` prints the `packageManager` version of `shared/package.json`; otherwise `npx --yes pnpm@<that version>` in its place.
  - At the root: `npm ci`, then `npm test`, `node scripts/sync-agents.mjs --check`, `node scripts/check-links.mjs`.
  - In `shared/`: `pnpm install --frozen-lockfile`, `pnpm run lint`, `pnpm run typecheck`, `pnpm test`, `pnpm run build`.
  - Integration, in `shared/`: start Docker's engine by hand if `docker info` does not answer (`dockerd` in the background), then `docker run -d --rm --name media-test-postgres -e POSTGRES_USER=media -e POSTGRES_PASSWORD=media-local-dev -e POSTGRES_DB=media -p 127.0.0.1:54330:5432 postgres:18`, then `TEST_DATABASE_URL=postgres://media:media-local-dev@127.0.0.1:54330/media pnpm run test:integration`, then `docker stop media-test-postgres`.
  - Also the GitHub Actions runs on the Batch Branch's last commit (`gh api repos/jimzord12/media-mcp-openrouter/commits/<sha>/check-runs`, and the Release workflow's push chain, which builds that commit's `build-<SHA>` image).
- **Only fakes.** Fixture mode, fake providers and synthetic media. No real OpenRouter call and no paid action. A step that would spend money goes to the Manager first.
- **Secrets.** Never ask for a secret, never print one, never write one in a file. A value only the owner can set goes to the Manager, which takes it to the owner; your checklist item then records that it is set.
- **Messages.** Send everything for the Manager with the `send_message` tool to session `@parent`: the Release Candidate for examination, a failing checklist item, a value only the owner can set, friction you met (the Manager writes the Friction Report), and anything outside your Stages.

## What the owner does in this project

These steps need the owner's own hand, so you prepare each and the Manager passes it on. Give each as the exact command or the exact place in GitHub.

- **The version tag.** A cloud session cannot push a tag. In Version Tagging you name the tag and the full commit SHA, and the owner pushes the tag from their machine.
- **The Batch Branch Merge into `main`** is the owner's, by hand, after the deploy's yes.
- **The production dispatch.** `release.yml` accepts a dispatch only from an actor on `RELEASE_ACTORS`. Read who that is, and if it is not a session of yours, prepare the dispatch (mode, `expected_commit`, `checks`) for the owner to start.

## The deploy's yes

The project has a Deploy Grant ([decision rights](../../project/decision-rights.md#pre-approved)). The Manager gives the yes itself unless the deploy meets a danger test of [Deploy Decision](../../../jz-software-factory/phases/release.md#deploy-decision) or the grant's own limit (anything that spends money or touches live users' data). In your checklist, say for each danger test and the grant's limit what this deploy does, so the Manager can judge: a first deploy may need a new paid resource, a secret or an account setting.

## Where you stop

Stop at the end of Rollback Plan Writing and send the Release Candidate to the Manager: the commit, the three files, and anything the owner must do. Deploy Approval and Deploy and Verify go on only after the Manager's examination and the deploy's yes.
