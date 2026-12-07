# Planning Intake: Release Batch v1-shared-service

Run by the Product Analyst on 6 December 2026. Each Work Request's kind, source and Size Score are also recorded in its own notes, as [Planning Intake](../../../jz-software-factory/phases/planning.md#planning-intake) says.

## Request Classification

All six are **Feature Requests** from **the owner**: none of the capabilities exists in the shared service yet. No duplicates, in the batch or in the Work Request Pool.

| Work Request | Task | What it delivers | Size Score | Why |
|---|---|---|---|---|
| DRAFT-7 | TASK-9 | Atomic job admission and the `generate_video` and `list_video_models` tools | 4 | Two Milestones: the OpenRouter video client, job schema, reservation, idempotency and key-revision lock; then the tools on top |
| DRAFT-8 | TASK-10 | Background polling and copy to private storage | 3 | One Milestone |
| DRAFT-9 | TASK-11 | Projected storage and watermark reclamation | 3 | One Milestone |
| DRAFT-10 | TASK-12 | Signed playback of real media with egress metering | 3 | One Milestone |
| DRAFT-11 | TASK-13 | The rest of CI: image build, gated deploy, populated migrations | 2 | Two or three Tasks; the pull-request checks already exist |
| DRAFT-12 | TASK-15 | First deploy of the shared service, in fixture mode | 2 | Two or three Tasks |

## Batch Size Check

**Sum 17, Batch Size Cap 8.** The owner chooses which Work Requests go back to the Work Request Pool. No Work Request has the Split Size Score.

The tasks' recorded order is a chain: DRAFT-7 → 8 → 9 → 10 → 11 → 12. DRAFT-11 and DRAFT-12 depend on the others only because they were planned as the release of the whole V1; the pipeline and a fixture-mode deploy can run on what exists today (auth, keys, uploads, fixture playback).

One more fact bears on the choice: the factory's [Release](../../../jz-software-factory/phases/release.md#deploy-and-verify) deploys each batch to the live service. The shared service has never been deployed, and DRAFT-11 and DRAFT-12 are what make a deploy possible.

| Option | Keeps | Sum | Gives | Costs |
|---|---|---|---|---|
| A. Generate and finish | DRAFT-7, DRAFT-8 | 7 | A job can be submitted and completes in the background, proven locally | Nothing goes live: the batch's Release has no shared service to deploy to |
| **B. First live deploy (recommended)** | DRAFT-7, DRAFT-11, DRAFT-12 | 8 | The gated pipeline, and the shared service live on Northflank in fixture mode, with job admission. Every later batch releases through a working pipeline. Deploy risks (free tier limits, migration job, private TLS) surface early | Live jobs are accepted but none completes until DRAFT-8 ships; harmless in fixture mode with no real users. DRAFT-12's smoke checks are limited to what exists |
| C. Pipeline only | DRAFT-11, DRAFT-12 | 4 | The smallest, fastest first Release | Leaves 4 points unused, since every other Work Request waits on DRAFT-7 |

Under B, DRAFT-8, DRAFT-9 and DRAFT-10 (sum 9) go back to the Work Request Pool for the next batches.

**Owner's choice, 6 December 2026: B.** The batch keeps DRAFT-7, DRAFT-11 and DRAFT-12, **sum 8**, within the Batch Size Cap. DRAFT-8, DRAFT-9 and DRAFT-10 leave the batch for the Work Request Pool; the Manager removes their batch mark.

## Planning Path Selection

Every Work Request is a Feature Request, so the batch takes the **Feature Request** path: the Intent Interview in full, Option Shaping, a new spec or a new section of one, and the owner approves the spec.

The owner already approved [the V1 specification](../../V1-SPEC.md), which records the intent and most decisions for all six. The Intent Interview will use it and ask the owner only what it leaves open.
