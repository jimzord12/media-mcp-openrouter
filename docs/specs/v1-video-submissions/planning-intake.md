# Planning Intake: Release Batch v1-video-submissions

Run by the Product Analyst on 11 December 2026. Each Work Request's kind, source, Size Score and Owner-approved Spec are also recorded in its own notes, as [Planning Intake](../../../jz-software-factory/phases/planning.md#planning-intake) says. The batch was picked by the Manager on the owner's behalf ([decision 1](manager-decisions.md)).

## Request Classification

| Work Request | Kind | Source | Size Score | Why this score |
|---|---|---|---|---|
| DRAFT-15, the push build prunes the image the live service points to | Bug Report | Release (v1-shared-service, v1.0.0) | **2** (new) | Two or three Tasks: the fix the Solutions Architect chooses among the draft's four options, with its tests, and the runbook text. Options 1 and 2 also need a lookup (the image Northflank runs, or the commit a release points at), which is a Task of its own |
| DRAFT-16, the deploy of v1.0.1 fails: the migration user may not create the `drizzle` schema (joined on 11 December 2026, [decision 13](manager-decisions.md)) | Bug Report | Release (v1-deploy-fix, v1.0.1) | **2** (new) | Two or three Tasks: the user that runs the migrations and its connection string on the job, with the runbook; the table owner and grants, so the service's user can use what the migrations create; the connection check proving the rights a migration needs, with its tests. The three choices the draft lists are technical, the Solutions Architect's |
| DRAFT-7 (TASK-9), reserve video submissions atomically | Feature Request | The owner | **4** (confirmed) | Two Milestones: the OpenRouter video client, job schema, atomic reservation, idempotency and key-revision lock; then `generate_video` and `list_video_models` on top. Scored at the Intake of v1-shared-service; Spec Review Round 2 of that batch (F14) found 4 defensible. Nothing since adds to it |

- **Duplicates:** none. DRAFT-14 (batch `v1-deploy-fix`) is a different fault, the first read of a paused service. DRAFT-15 and DRAFT-16 both broke a Release, but in different parts: the image prune, and the database rights of the migration job. `v1-deploy-fix` does not change `scripts/prune-build-images.mjs` or `docs/DEPLOY.md`'s image steps.
- **Owner-approved Specs carried out:**
  - **DRAFT-7** carries out [the V1 specification](../../V1-SPEC.md), approved outside Planning ([Project Choices](../../project/project-choices.md)): Decision 4 (key changes blocked while active jobs need the key), Decision 6 (one per user, five in total, atomic; request ID and fingerprint; identical retry returns the job; differing reuse rejected; no automatic resubmission; no queue, quota or spending cap), Decision 9 (text, frames, references; validate before a paid request; never drop an input silently), Decision 10 (explicit model honoured, configured default otherwise, no substitution, the owner picks production defaults), Decision 13 (no automated test or release generates paid videos), and section 5, slices 3 and 4. No later Owner-approved Spec names a change to these sections.
  - **DRAFT-15** carries out none. It asks for behaviour the runbook (`docs/DEPLOY.md`) already describes: the verified image the owner sets Northflank up from exists until the deploy.
  - **DRAFT-16** carries out none. It asks for behaviour the v1-shared-service spec (section 4.1, `mode: deploy`) and the runbook already describe: the migration job applies the migrations to the production database.

## Batch Size Check

**Sum 8 (DRAFT-7 4, DRAFT-15 2, DRAFT-16 2), Batch Size Cap 8.** At the cap, not over it. No Work Request has the Split Size Score. Nothing needs to leave. (Before DRAFT-16 joined, the sum was 6.)

The batch has no room left. If Spec Writing's Spec Size Re-check scores any request higher (DRAFT-16 at 3 if the grants and the connection check prove bigger than one Task each), the batch goes over and one request must leave. The Product Analyst's recommendation then would be **DRAFT-7 leaves first**, as the Manager leans: DRAFT-15 and DRAFT-16 each block the next Release, and DRAFT-7 alone frees 4 points.

## Planning Path Selection

The batch mixes a Feature Request and two Bug Reports, so it takes the strictest path, **Feature Request**: the Intent Interview in full, Option Shaping, a new spec or a new section of one, and the owner approves the spec. Under [the experiment](manager-decisions.md) (decision 4), the Manager answers and approves on the owner's behalf.

- **DRAFT-7** is interviewed and shaped only on what the V1 specification leaves open.
- **DRAFT-15 and DRAFT-16** are asked nothing: a Bug Report has no intent to find, and its fix options are a technical choice, the Solutions Architect's. Each one's part of the spec is a Delta Spec, expected behaviour against actual.
