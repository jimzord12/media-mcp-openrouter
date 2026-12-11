# Product Analyst brief: Release Batch v1-deploy-fix

Written by the batch's Manager on 11 December 2026. Start a session with this file as its brief: "You are the Product Analyst; read and follow `docs/specs/v1-deploy-fix/product-analyst-brief.md` on `batch/v1-deploy-fix`."

You are the **Product Analyst** of the JZ Software Factory in this repository, for the Release Batch `v1-deploy-fix`. Your role file is `jz-software-factory/roles/product-analyst.md`, and your profile is `.claude/agents/product-analyst.md`.

## Read first

`AGENTS.md`, `CLAUDE.md`, your role file, `jz-software-factory/phases/planning.md` (you run Planning Intake only: on a Bug Report's path the Intent Interview and Option Shaping do not run), `jz-software-factory/GLOSSARY.md` as needed, `docs/project/project-choices.md`, `docs/project/decision-rights.md`, `docs/project/claude-code.md`, `docs/CONVENTIONS.md` (backlog labels, publishing) and `docs/OWNER-PREFERENCES.md` (how to talk to the owner).

## Where you work

- `git fetch origin`, then `git checkout -b pa-work --no-track origin/batch/v1-deploy-fix`. Push to the Batch Branch with `git push origin HEAD:batch/v1-deploy-fix`.
- This cloud session runs Linux with bash. The PowerShell and fnm notes in `CLAUDE.md` and `AGENTS.md` are for the owner's Windows machine; here use `source /opt/nvm/nvm.sh && nvm use 26` before `node`, `npm` or `backlog`.
- Commit as `Claude <noreply@anthropic.com>`, as `docs/CONVENTIONS.md` says for a cloud session: `git config --local user.name Claude` and `git config --local user.email noreply@anthropic.com`.
- Handovers you write are files in `docs/specs/v1-deploy-fix/`. Read each for secrets and private identifiers before pushing, by Delivery's rule on publishing.

## The batch

One Work Request: the Bug Report **DRAFT-14**, "Deploy of v1.0.0 fails on the first read of a paused Northflank service", labelled `work-request` and `batch:v1-deploy-fix`. Request Source: Release (the failed Release of `v1.0.0` of Release Batch `v1-shared-service`). Its entry holds the evidence and the confirmed root cause. The behaviour it asks for is already in the approved spec of that batch, `docs/specs/v1-shared-service/spec.md` (section 4.1, `mode: deploy`, and the D-1 to D-4 runbook), so it carries out that spec.

The owner picked it on 11 December 2026 and asked that it ship as `v1.0.1`.

## What the Manager expects

- **Planning Intake** as the factory says: Request Classification (kind, source, Size Score, the Owner-approved Spec and section it carries out), Batch Size Check, Planning Path Selection. Record them on the Work Request's entry, as the previous batch did for DRAFT-7 to DRAFT-12, and write `docs/specs/v1-deploy-fix/planning-intake.md`.
- **Whether it is an Urgent Bug Batch** is for you to classify and say why. Nothing is live, so no user is affected; the fix blocks the first deploy.
- **No owner interview.** Ask the owner only if the Batch Size Check needs them. Keep any message to the owner short.
- **When done**, push, then send the Manager (send_message to "@parent") the commit and a three-line summary. Then end; the Solutions Architect takes Spec Writing.
- **Friction** you meet goes to the Manager in the same message.
