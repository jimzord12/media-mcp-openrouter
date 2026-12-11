# Planning Intake: Release Batch v1-video-submissions

Run by the Product Analyst on 11 December 2026. Each Work Request's kind, source, Size Score and Owner-approved Spec are also recorded in its own notes, as [Planning Intake](../../../jz-software-factory/phases/planning.md#planning-intake) says. The batch was picked by the Manager on the owner's behalf ([decision 1](manager-decisions.md)).

## Request Classification

| Work Request | Kind | Source | Size Score | Why this score |
|---|---|---|---|---|
| DRAFT-15, the push build prunes the image the live service points to | Bug Report | Release (v1-shared-service, v1.0.0) | **2** (new) | Two or three Tasks: the fix the Solutions Architect chooses among the draft's four options, with its tests, and the runbook text. Options 1 and 2 also need a lookup (the image Northflank runs, or the commit a release points at), which is a Task of its own |
| DRAFT-7 (TASK-9), reserve video submissions atomically | Feature Request | The owner | **4** (confirmed) | Two Milestones: the OpenRouter video client, job schema, atomic reservation, idempotency and key-revision lock; then `generate_video` and `list_video_models` on top. Scored at the Intake of v1-shared-service; Spec Review Round 2 of that batch (F14) found 4 defensible. Nothing since adds to it |

- **Duplicates:** none. DRAFT-14 (batch `v1-deploy-fix`) is a different fault, the first read of a paused service. `v1-deploy-fix` does not change `scripts/prune-build-images.mjs` or `docs/DEPLOY.md`'s image steps.
- **Owner-approved Specs carried out:**
  - **DRAFT-7** carries out [the V1 specification](../../V1-SPEC.md), approved outside Planning ([Project Choices](../../project/project-choices.md)): Decision 4 (key changes blocked while active jobs need the key), Decision 6 (one per user, five in total, atomic; request ID and fingerprint; identical retry returns the job; differing reuse rejected; no automatic resubmission; no queue, quota or spending cap), Decision 9 (text, frames, references; validate before a paid request; never drop an input silently), Decision 10 (explicit model honoured, configured default otherwise, no substitution, the owner picks production defaults), Decision 13 (no automated test or release generates paid videos), and section 5, slices 3 and 4. No later Owner-approved Spec names a change to these sections.
  - **DRAFT-15** carries out none. It asks for behaviour the runbook (`docs/DEPLOY.md`) already describes: the verified image the owner sets Northflank up from exists until the deploy.

## Batch Size Check

**Sum 6, Batch Size Cap 8.** Within the cap, 2 points of room. No Work Request has the Split Size Score. Nothing needs to leave.

## Planning Path Selection

The batch mixes a Feature Request and a Bug Report, so it takes the strictest path, **Feature Request**: the Intent Interview in full, Option Shaping, a new spec or a new section of one, and the owner approves the spec. Under [the experiment](manager-decisions.md) (decision 4), the Manager answers and approves on the owner's behalf.

- **DRAFT-7** is interviewed and shaped only on what the V1 specification leaves open.
- **DRAFT-15** is asked nothing: a Bug Report has no intent to find, and its fix options are a technical choice, the Solutions Architect's. Its part of the spec is a Delta Spec, expected behaviour against actual.
