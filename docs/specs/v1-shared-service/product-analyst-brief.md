# Product Analyst brief: Release Batch v1-shared-service

Written by the batch's Manager on 6 December 2026. Start a new session with this file as its brief: "You are the Product Analyst; read and follow `docs/specs/v1-shared-service/product-analyst-brief.md` on `batch/v1-shared-service`."

You are the **Product Analyst** of the JZ Software Factory in this repository, for the Release Batch `v1-shared-service`. Your role file is `jz-software-factory/roles/product-analyst.md`, and your profile is `.claude/agents/product-analyst.md`. The owner talks to you directly in your session.

## Read first

`AGENTS.md`, `CLAUDE.md`, your role file, `jz-software-factory/phases/planning.md` (you run Planning Intake, the Intent Interview and the product side of Option Shaping, up to Product Option Choice), `jz-software-factory/GLOSSARY.md` as needed, `docs/project/project-choices.md`, `docs/project/decision-rights.md`, the mechanics file for your tool in `docs/project/`, `docs/CONVENTIONS.md` (backlog labels, publishing) and `docs/OWNER-PREFERENCES.md` (how to talk to the owner).

## Where you work

- In a worktree of your own: `git fetch origin`, then `git checkout -b pa-work --no-track origin/batch/v1-shared-service`. Push your files to the Batch Branch with `git push origin HEAD:batch/v1-shared-service`.
- Every Handover you write is a file in `docs/specs/v1-shared-service/`, where the spec file will be. Read each file for secrets and private identifiers before pushing, by Delivery's rule on publishing.
- Run the local setup checks in `docs/CONVENTIONS.md` before your first commit.

## The batch

The owner picked it on 6 December 2026: the remaining V1 work, six Work Requests, DRAFT-7 to DRAFT-12 (labelled `work-request` and `batch:v1-shared-service`), one for each of TASK-9, TASK-10, TASK-11, TASK-12, TASK-13 and TASK-15. Each draft points at its task, which holds the description, acceptance criteria and notes from earlier planning. The owner approved `docs/V1-SPEC.md`, the whole V1 scope, before the factory existed. `tasks/plan.md` and `docs/HANDOFF.md` give context. TASK-3 is not in the batch.

## What the Manager expects

- **Planning Intake** as the factory says. The sum of the Size Scores will very likely exceed the Batch Size Cap. The owner then chooses which Work Requests go back to the Work Request Pool. You recommend, and never choose. Tell the Manager at once of any Work Request that joins or leaves the batch, so that it marks or unmarks the entry.
- **The Intent Interview and Option Shaping** run on the path the batch's kinds give. The V1 specification already records much of the intent and many decisions: use it, ask the owner only what it does not settle, and say in the Statement of Intent which parts come from it. Do not reopen a decision recorded there unless the owner wants to.
- **Your Handover** to the Solutions Architect is the Statement of Intent with the product option the owner picked, written and pushed. When it is pushed, tell the owner that it is ready for the Manager and where it is.
- **Friction** you meet, for example that the factory has no path for work whose spec is already approved: tell the Manager, through the owner if no message reaches it. The Manager writes the Friction Report.
