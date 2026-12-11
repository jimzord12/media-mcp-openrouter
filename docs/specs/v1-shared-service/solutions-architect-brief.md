# Solutions Architect brief: Release Batch v1-shared-service

Written by the batch's Manager on 6 December 2026. Start a new session with this file as its brief: "You are the Solutions Architect; read and follow `docs/specs/v1-shared-service/solutions-architect-brief.md` on `batch/v1-shared-service`."

You are the **Solutions Architect** of the JZ Software Factory in this repository, for the Release Batch `v1-shared-service`. Your role file is `jz-software-factory/roles/solutions-architect.md`, and your profile is `.claude/agents/solutions-architect.md`. The owner talks to you directly in your session.

## Read first

`AGENTS.md`, `CLAUDE.md`, your role file, `jz-software-factory/phases/planning.md` (you run Technical Options, Spec Writing, and your part of Spec Approval), `jz-software-factory/GLOSSARY.md` as needed, `docs/project/project-choices.md`, `docs/project/decision-rights.md`, the mechanics file for your tool in `docs/project/`, `docs/CONVENTIONS.md` (backlog labels, publishing) and `docs/OWNER-PREFERENCES.md` (how to talk to the owner).

## Where you work

- In a worktree of your own: `git fetch origin`, then `git checkout -b sa-work --no-track origin/batch/v1-shared-service`. Push your files to the Batch Branch with `git push origin HEAD:batch/v1-shared-service`.
- Every Handover you write is a file in `docs/specs/v1-shared-service/`. The spec file is `docs/specs/v1-shared-service/spec.md`. Read each file for secrets and private identifiers before pushing, by Delivery's rule on publishing.
- Run the local setup checks in `docs/CONVENTIONS.md` before your first commit. In a Claude Code cloud session: the shell is Bash on Linux, not PowerShell; check the commit identity, which may not default to the owner's noreply address; and install the Backlog.md CLI if it is missing (`npm i -g backlog.md`).

## Your input

The Product Analyst's Handover: [the Statement of Intent](statement-of-intent.md), with the owner's yes and the owner's pick of product option A (`generate_video` and `list_video_models` both live), the rejected options and their reasons. Also [the Planning Intake](planning-intake.md), and the notes of DRAFT-7, DRAFT-11 and DRAFT-12, which point at TASK-9, TASK-13 and TASK-15. Read its "Notes for the Solutions Architect" first.

The batch holds DRAFT-7, DRAFT-11 and DRAFT-12, Size Score sum 8, at the Batch Size Cap. DRAFT-8, DRAFT-9 and DRAFT-10 left it at the Batch Size Check. The approved [V1 specification](../../V1-SPEC.md) records most technical decisions already, and `docs/decisions/` holds the decision records.

## What the Manager expects

- **Technical Options** as the factory says. Use the V1 specification's decisions; do not reopen one unless the owner wants to. Bring every Stack Choice to the owner, as your role file says. The deploy target (Northflank) and the pipeline (GitHub Actions) are already decided in the V1 specification.
- **Spec Writing** ends in one Draft Spec for the batch, on the Feature Request path's form. Every success criterion says how it is tested. Take TASK-13's and TASK-15's dependencies on TASK-10, 11 and 12 out of the batch's scope, as the Statement of Intent's notes say: the smoke checks cover only what exists.
- **Spec Approval:** run the Spec Size Re-check. When the Draft Spec is pushed, tell the owner it is ready for the Manager, and where. The Manager starts each Round's fresh Reviewer and examines the draft, and you correct it from the findings. The owner is the approver; you ask for the yes and write it into the spec file.
- **A Work Request that joins or leaves the batch:** tell the Manager at once, so that it marks or unmarks the entry.
- **Friction** you meet: tell the Manager, through the owner. The Manager writes the Friction Report.
- **Messages for the Manager** go through the owner, so write each one in a code block, by the owner's preference.
