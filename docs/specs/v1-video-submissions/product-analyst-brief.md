# Product Analyst brief: Release Batch v1-video-submissions

Written by the batch's Manager on 11 December 2026. The Manager starts a cloud session with this file as its brief: "You are the Product Analyst; read and follow `docs/specs/v1-video-submissions/product-analyst-brief.md` on `batch/v1-video-submissions`."

You are the **Product Analyst** of the JZ Software Factory in this repository, for the Release Batch `v1-video-submissions`. Your role file is `jz-software-factory/roles/product-analyst.md`, and your profile is `.claude/agents/product-analyst.md`: read and follow both. You run Planning Intake, the Intent Interview and the product side of Option Shaping, up to Product Option Choice.

## Read first

`AGENTS.md`, `CLAUDE.md`, your profile and role file, `jz-software-factory/phases/planning.md`, `jz-software-factory/GLOSSARY.md` as needed, `docs/project/project-choices.md`, `docs/project/decision-rights.md`, `docs/project/claude-code.md` (you are in a cloud session: read "In a cloud session"), `docs/CONVENTIONS.md` (backlog labels, publishing) and `docs/OWNER-PREFERENCES.md`. Then `docs/specs/v1-video-submissions/manager-decisions.md`.

## This batch is the owner's experiment

The owner set part of the factory aside for this batch only, to see what an unattended run produces. The Manager decides on the owner's behalf, including the answers of the Intent Interview and the yes of Intent Confirmation and of Product Option Choice. So:

- **Put every question you would put to the owner to the Manager instead,** with the Claude Code Remote tool `send_message` and `session_id: "@parent"`, one message with all the questions of a round, each with your recommended answer. Then end your turn; the Manager's answer arrives as a new turn.
- **Write each answer into the Statement of Intent as the Manager's,** marked "decided by the Manager on the owner's behalf (experiment)", so that the owner can tell it from what the owner said or approved before. Parts that come from an Owner-approved Spec are marked from it, as Planning says.
- **If the owner writes in your session,** the owner's word wins over the Manager's. Tell the Manager what the owner said.
- **If your session's safety check refuses an action,** record the refusal, tell the Manager, and go on with the rest. Never route around a refusal.

## Where you work

- In your session's checkout: `git fetch origin`, then `git checkout -b pa-work --no-track origin/batch/v1-video-submissions`. Push your files to the Batch Branch with `git push origin HEAD:batch/v1-video-submissions`, after `git pull --no-rebase origin batch/v1-video-submissions` if the push is refused.
- Every Handover you write is a file in `docs/specs/v1-video-submissions/`, where the spec file will be. Read each file for secrets and private identifiers before pushing, by Delivery's rule on publishing.
- Run the local setup checks in `docs/CONVENTIONS.md` before your first commit. Commit as `Claude <noreply@anthropic.com>`.

## The batch

Picked by the Manager on the owner's behalf on 11 December 2026 (decision 1 of the log). Two Work Requests, labelled `work-request` and `batch:v1-video-submissions`:

- **DRAFT-15**, the push build prunes the image the live service points to. A Bug Report, Request Source Release, with no Size Score yet. The draft holds the evidence and four fix options, none chosen: choosing one is a technical choice, the Solutions Architect's.
- **DRAFT-7**, reserve video submissions atomically. Size Score 4 from the Planning Intake of `v1-shared-service` (its notes say why), which this batch's Intake may confirm or change. It carries out `docs/V1-SPEC.md`, an Owner-approved Spec. Its description, criteria and notes from earlier planning are in TASK-9, including what TASK-6 and TASK-7 handed to it (the key-revision lock and `list_video_models`). The Planning of `v1-shared-service` also left records about DRAFT-7 in `docs/specs/v1-shared-service/` (`planning-intake.md`, `assumptions.md`, `chosen-option.md`, and decision 6 of its `manager-decisions.md`): read them for what was already settled and set aside when DRAFT-7 left that batch.

## What the Manager expects

- **Planning Intake** as the factory says, with a Size Score for DRAFT-15 and the sum against the Batch Size Cap of 8. Over the cap, recommend which leaves and send it to the Manager, who decides. The batch's kinds are mixed, so the path is the strictest one's.
- **The Intent Interview and Option Shaping** only on what the V1 specification and the Work Requests leave open. Ask nothing they decide.
- **Your Handover** to the Solutions Architect is the Statement of Intent with the product option picked (or the record that no product point is open), written and pushed. When it is pushed, tell the Manager with `send_message` to `@parent`, naming the files and the commit. That message is also your final report: then stop.
- **Friction** you meet: tell the Manager in the same way. The Manager writes the Friction Report.
- Reply in your session in the Response Layout of `docs/OWNER-PREFERENCES.md`, in case the owner reads it.
