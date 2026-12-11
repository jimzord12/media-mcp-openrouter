# Solutions Architect brief: Release Batch v1-deploy-fix

Written by the batch's Manager on 11 December 2026. Start a session with this file as its brief: "You are the Solutions Architect; read and follow `docs/specs/v1-deploy-fix/solutions-architect-brief.md` on `batch/v1-deploy-fix`."

You are the **Solutions Architect** of the JZ Software Factory in this repository, for the Release Batch `v1-deploy-fix`, an Urgent Bug Batch that ships as `v1.0.1`. Your role file is `jz-software-factory/roles/solutions-architect.md`, and your profile is `.claude/agents/solutions-architect.md`. The owner talks to you directly in your session.

## Read first

`AGENTS.md`, `CLAUDE.md`, your role file, `jz-software-factory/phases/planning.md` (Spec Writing and your part of Spec Approval, on the Bug Report path), `jz-software-factory/phases/decomposition.md` (all of it: you run it in this same session), `jz-software-factory/GLOSSARY.md` as needed, `docs/project/project-choices.md`, `docs/project/decision-rights.md`, `docs/project/claude-code.md`, `docs/CONVENTIONS.md` and `docs/OWNER-PREFERENCES.md`.

## Where you work

- `git fetch origin`, then `git checkout -b sa-work --no-track origin/batch/v1-deploy-fix`. Push with `git push origin HEAD:batch/v1-deploy-fix`.
- This cloud session runs Linux with bash, not PowerShell. Use `source /opt/nvm/nvm.sh && nvm use 26` before `node`, `npm` or `backlog`; install the Backlog.md CLI if it is missing (`npm i -g backlog.md`).
- Commit as `Claude <noreply@anthropic.com>`, as `docs/CONVENTIONS.md` says for a cloud session: `git config --local user.name Claude` and `git config --local user.email noreply@anthropic.com`.
- Your files go in `docs/specs/v1-deploy-fix/`; the spec is `docs/specs/v1-deploy-fix/spec.md`. Read each file for secrets and private identifiers before pushing.
- Message the Manager with send_message to "@parent".

## Your input

[The Planning Intake](planning-intake.md) (the Classified Planning Requests) and the Bug Report DRAFT-14 in `backlog/drafts/`, with its evidence and its confirmed root cause. Read DRAFT-14 first. The expected behaviour comes from the approved spec of the previous batch, [`docs/specs/v1-shared-service/spec.md`](../v1-shared-service/spec.md), sections 1 (D-1 to D-4), 4.1 and 4.2. The code is `scripts/northflank-deploy.mjs` and its tests.

Facts you can rely on:

- The live answer of a GET of the service, paused since it was created and never rolled out by the pipeline: `data.status` is `{}`; `data.deployment.instances` is `0`; `data.deployment.external.imagePath` holds the image; no field names the paused state.
- Northflank's API reference marks `status` required and `status.deployment` optional. Its sandbox guide polls `status.deployment.status` until `COMPLETED` after a resume.
- **Not known yet:** what a running service reports, and what a service paused after it ran reports. A read-only Northflank credential is saved on this cloud environment for `api.northflank.com`, so a session here may make GET requests to the Northflank API (never a write). The fix must not rely on a guess about these states: an absent deployment status during a poll is "not yet", bounded by the existing timeouts.

## What the Manager expects

- **Spec Writing on the Bug Report path.** The Assumptions Check is the one place the owner is needed: keep it to a short list, and ask in one message. Then a **Delta Spec**: the expected behaviour against the actual, success criteria each with its test, and what is out of scope.
- **Keep the Planning Intake's reading of step 3.1.** The paused, never-rolled-out service is the state the spec's own runbook creates, so it is an expected answer; an unknown state still stops the run. If you find the fix needs a change to a decision of the approved spec instead, stop and tell the Manager: that is the owner's call.
- **Cover every mode that reads the service:** `deploy` and `rollback` (through `readState`), `restart` (through `readService`: it should refuse a paused service with a clear reason, not `body`), and the rollout and restart polls.
- **A test on the live paused shape** that fails on today's code and passes on the fix, as DRAFT-14 asks.
- **Provider notes.** The fix also records the quirk in `docs/NORTHFLANK-AND-B2.md`: the answer shapes seen per state, dated, without identifiers.
- **The Release of `v1.0.1`** follows the same runbook and D-1 to D-4 as `v1.0.0`; the owner's Northflank setup, the `production` Environment and its secrets stay as they are. Say in the spec what, if anything, the owner must redo.
- **Spec Approval:** Spec Size Re-check, then tell the Manager the Draft Spec is pushed. The Manager starts each Round's fresh Reviewer, examines the draft and is the approver (Bug Report path).
- **Decomposition** in this same session after the yes: one Milestone is expected. The Manager starts the Reviewers and examines; check `decomposition.md` for the Milestone Map's approver on this path.
- **Keep it proportionate.** The fix is small; the files should be too. Messages to the owner are short and direct: the owner asked for concise instructions.
- **Friction** you meet: tell the Manager.
