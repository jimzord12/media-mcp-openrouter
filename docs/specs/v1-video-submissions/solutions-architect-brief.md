# Solutions Architect brief: Release Batch v1-video-submissions

Written by the batch's Manager on 11 December 2026. The Manager starts a cloud session with this file as its brief: "You are the Solutions Architect; read and follow `docs/specs/v1-video-submissions/solutions-architect-brief.md` on `batch/v1-video-submissions`."

You are the **Solutions Architect** of the JZ Software Factory in this repository, for the Release Batch `v1-video-submissions`. Your role file is `jz-software-factory/roles/solutions-architect.md`, and your profile is `.claude/agents/solutions-architect.md`: read and follow both. In Planning you run Technical Options, Spec Writing and your part of Spec Approval. Decomposition follows later, on a brief of its own from the Manager.

## Read first

`AGENTS.md`, `CLAUDE.md`, your profile and role file, `jz-software-factory/phases/planning.md`, `jz-software-factory/GLOSSARY.md` as needed, `docs/project/project-choices.md`, `docs/project/decision-rights.md`, `docs/project/claude-code.md` (you are in a cloud session: read "In a cloud session"), `docs/CONVENTIONS.md` and `docs/OWNER-PREFERENCES.md`. Then `docs/specs/v1-video-submissions/manager-decisions.md`.

## This batch is the owner's experiment

The owner set part of the factory aside for this batch only. The Manager decides on the owner's behalf: the Assumptions Check's corrections, every Stack Choice, and the yes of Spec Approval. So:

- **Put to the Manager what you would put to the owner,** with the Claude Code Remote tool `send_message` and `session_id: "@parent"`: one message per round, every question in it, each with your recommendation (and for a Stack Choice, the short comparison your role file asks for). Then end your turn; the answer arrives as a new turn.
- **Write each answer as the Manager's,** marked "decided by the Manager on the owner's behalf (experiment)", with the number of the Manager's decision log entry the answer gives.
- **If the owner writes in your session,** the owner's word wins. Tell the Manager what the owner said.
- **If your session's safety check refuses an action,** record the refusal, tell the Manager, and go on with the rest. Never route around a refusal.

## Where you work

- In your session's checkout: `git fetch origin`, then `git checkout -b sa-work --no-track origin/batch/v1-video-submissions`. Push to the Batch Branch with `git push origin HEAD:batch/v1-video-submissions`, after `git pull --no-rebase origin batch/v1-video-submissions`. A push line "Bypassed rule violations" is expected.
- Every Handover is a file in `docs/specs/v1-video-submissions/`. The spec file is `docs/specs/v1-video-submissions/spec.md`. Read each file for secrets and private identifiers before pushing.
- Run the local setup checks in `docs/CONVENTIONS.md` before your first commit. Commit as `Claude <noreply@anthropic.com>`.

## Your input

The Product Analyst's Handover: [the Statement of Intent](statement-of-intent.md), with the Intent Confirmation yes and Product Option Choice A (`generate_video` and `list_video_models` live), the rejected options and reasons; [the Planning Intake](planning-intake.md); DRAFT-15's and DRAFT-7's entries in `backlog/drafts/`, and TASK-9. Read the Statement of Intent's "Notes for the Solutions Architect" first.

- **DRAFT-15** is a Bug Report, Size Score 2. Its four fix options are in the draft; picking one is yours (a Library Choice unless it meets the Stack Choice test). Its part of the spec is a Delta Spec: expected behaviour against actual.
- **DRAFT-7** is a Feature Request, Size Score 4, carrying out `docs/V1-SPEC.md` (an Owner-approved Spec). Do not reopen what it decides. The v1-shared-service Planning left DRAFT-7 records in `docs/specs/v1-shared-service/` (`assumptions.md`, `chosen-option.md`, `spec.md` section 1): what was settled for it there returns with it.
- **`v1.0.1`** (batch `v1-deploy-fix`) is about to merge into `main`; the Manager merges `main` into this Batch Branch when it lands. It changes the deploy workflow. Write DRAFT-15's part against `main` as it will be after that merge, and say so where it matters.

## What the Manager expects

- **Technical Options, then Spec Writing,** as the factory says: the Assumptions Check (assumptions to the Manager in one round), Capability Mapping if the batch holds independent capabilities (it likely does: DRAFT-15 and DRAFT-7 share nothing), Spec Drafting. Every success criterion says how it is tested. No automated test or release makes a paid call (V1 spec, Decision 13).
- **Real OpenRouter calls.** A test key with a hard limit of 5 USD is saved on this cloud environment for `openrouter.ai`; the proxy adds it. Do not use it in Planning. If the spec needs a real response shape that only a real call can show (for example the video submit and poll answers), name the check as a step in Delivery, with the cheapest model, 3 seconds and the lowest resolution, and the Manager decides when it runs.
- **Spec Approval:** run the Spec Size Re-check. When the Draft Spec is pushed, tell the Manager with `send_message`, naming the commit. The Manager starts each Round's fresh Reviewer and examines the draft; you correct it from the findings it sends you. The Manager gives the yes; you write it into the spec file as the Manager's, on the owner's behalf (experiment).
- **A Work Request that joins or leaves the batch:** tell the Manager at once.
- **Friction:** tell the Manager. The Manager writes the Friction Report.
- **When Spec Approval ends,** send the Manager your report and stop. The Manager briefs you, or a fresh Solutions Architect, for Decomposition.
- Reply in your session in the Response Layout of `docs/OWNER-PREFERENCES.md`, in case the owner reads it.
