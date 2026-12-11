# Statement of Intent: Release Batch v1-video-submissions

Written by the Product Analyst on 11 December 2026, from the [Planning Intake](planning-intake.md), [the V1 specification](../../V1-SPEC.md), the Work Requests and the earlier planning of DRAFT-7 in [v1-shared-service](../v1-shared-service/statement-of-intent.md). The batch holds DRAFT-7 (TASK-9, a Feature Request), DRAFT-15 and DRAFT-16 (Bug Reports).

How each line is marked:

- *(V1 spec, Decision N)*: decided by the owner in the V1 specification, an Owner-approved Spec. Not asked again.
- *(owner, v1-shared-service, date)*: the owner's own answer in the Planning of v1-shared-service, given for DRAFT-7 before it left that batch, and recorded there as standing for the batch that takes it.
- *(Manager, experiment)* and *(Qn)*: decided by the Manager on the owner's behalf (experiment), under [decision 4](manager-decisions.md) of this batch; Qn is the Manager's answer to that question, below.
- *(DRAFT-15)*, *(DRAFT-16)*: the Bug Report's expected behaviour, from its own text, the runbook and the v1-shared-service spec. A Bug Report is not interviewed. DRAFT-16 joined after Intent Confirmation ([decision 13](manager-decisions.md)); its lines add nothing to what was confirmed.

**Intent Confirmation: yes, decided by the Manager on the owner's behalf (experiment),** on 11 December 2026, on the draft as written at `229b548` with the answers below ([decision 9](manager-decisions.md)).

## The Manager's answers to the Intent Interview

Questions Q1 to Q4 went to the Manager on 11 December 2026. Each answer is **decided by the Manager on the owner's behalf (experiment)**, and is the one the Product Analyst recommended. The lines above that cite a question rest on its answer.

| Question | Answer | Decision log |
|---|---|---|
| Q1. Which tools go live | A: `generate_video` and `list_video_models` both live | [5](manager-decisions.md) |
| Q2. Fixture mode and the fixture completer | The live service stays in fixture mode (`MEDIA_PROVIDER=fake`), with the owner's fixture completer (a fake job finishes 5 seconds after acceptance) | [6](manager-decisions.md) |
| Q3. The audio warning | `generate_video` warns that a silent result is not guaranteed when no audio is asked of a model that may add it | [7](manager-decisions.md) |
| Q4. Production default video models | None in this batch: fixture defaults; chosen with DRAFT-8 | [8](manager-decisions.md) |

## Statement of Intent

- **Outcome:**
  - The shared service accepts generate-video jobs safely: a request is reserved atomically against the limits before anything reaches a provider, a retry never makes a second job, and a key change waits for the jobs that need the key *(V1 spec, Decisions 4 and 6)*.
  - The image the owner sets Northflank up from for a Release is still there when the owner needs it, until the deploy *(DRAFT-15)*.
  - A deploy's migration job applies the migrations to the production database, and the service can then use the tables they create *(DRAFT-16)*.
- **User:** the owner alone, through one test user, on Claude Android and Claude web *(owner, v1-shared-service, 6 December 2026)*.
- **Why now:** DRAFT-7 is the base that DRAFT-8, DRAFT-9 and DRAFT-10 build on. DRAFT-15 breaks the next Release's own setup *(Manager, experiment: decision 1)*.
- **Success:**
  - From the phone, a fake generate-video request is accepted, and a retry with the same request ID returns the same job. Reusing an ID with different inputs is rejected *(owner, v1-shared-service, 6 December 2026; V1 spec, Decision 6)*.
  - A second request while the user's job is active gets a clear "at capacity" answer; so does any request when five jobs are active *(V1 spec, Decision 6)*.
  - A fake job finishes 5 seconds after it was accepted, which frees the user's slot; real completion stays in DRAFT-8 *(owner, v1-shared-service, 7 December 2026: assumption 2, option D; Q2)*.
  - When length or resolution is missing, the tool does not submit: it replies with the options the model offers, so that Claude asks the owner first. The provider never chooses a price-setting option. The confirmed request goes under a new request ID *(owner, v1-shared-service, 6 December 2026; V1 spec, Decision 6)*.
  - An unsupported model, input or combination is refused before any submission, with the reason and the compatible models; no input is dropped silently *(V1 spec, Decisions 9 and 10)*. When the user asks for no audio on a model that may add it anyway, the reply says a silent result is not guaranteed *(TASK-7 review note; Q3)*.
  - The owner can ask Claude which models, lengths, resolutions and other options exist before asking for a video *(owner, v1-shared-service, 6 December 2026: option A; Q1)*.
  - An uploaded image used as a frame or reference is read back from private storage by the live service: the B2 read that v1-shared-service left for this batch *(v1-shared-service spec, section 1)*.
  - Changing or clearing the OpenRouter key is refused while a job that needs it is reserved or active *(V1 spec, Decision 4; TASK-6's handover in TASK-9)*.
  - Records-only pushes made during a Release no longer leave the Northflank service or migration job pointing at a deleted image: a resume or restart before the deploy works *(DRAFT-15)*.
  - A deploy's migration run succeeds on the production database, and the connection check of the Pre-launch Checklist fails when the migration user lacks the rights a migration needs, not only when it cannot connect *(DRAFT-16)*.
- **Constraints:**
  - The live service stays in fixture mode (`MEDIA_PROVIDER=fake`): no real OpenRouter video submission from the live service in this batch *(Q2)*. No automated test or release generates a paid video *(V1 spec, Decision 13)*.
  - One job per user and five in total, configurable and atomic; no queue, daily quota or app spending cap; OpenRouter alone decides spending *(V1 spec, Decision 6)*.
  - Never resubmit automatically when the provider may already have accepted a request *(V1 spec, Decision 6)*.
  - $0 in shared infrastructure spend; no secrets in the repository *(V1 spec)*.
- **Out of scope:**
  - Jobs finishing for real, status and history, storage reclamation and real playback: DRAFT-8, DRAFT-9 and DRAFT-10, in the Work Request Pool.
  - The production default models: fixture defaults for now *(V1 spec, Decision 10; Q4)*.
  - Access for anyone but the owner; narrowing the storage key, which the owner does before real users are let in *(owner, v1-shared-service, 6 December 2026)*.
  - ChatGPT Sites (TASK-3).

## Product options

Only one product point is open that no Owner-approved Spec settles: which tools the live service shows. DRAFT-15 has no product option: its fixes are technical, the Solutions Architect's. The three options are the ones the owner chose between on 6 December 2026, unchanged.

| Option | What it is | Gives | Costs |
|---|---|---|---|
| **A. Generate and browse (recommended; the owner's earlier pick)** | `generate_video` and `list_video_models` both live | The owner can see which models, lengths and resolutions exist before asking for a video, and Claude can answer the "what length?" question from the list | One more tool; small, since the catalog and validation exist (TASK-7) |
| B. Generate only | `generate_video` alone; its refusals list compatible models and options | One tool less | No way to see what is on offer without first asking for a video |
| C. Generate behind a switch | Both tools built, off on the live service until DRAFT-8 | No live job that is accepted and never finishes for real | Breaks the success line of a fake request accepted from the phone; with the fixture completer, its reason is gone |

## Product Option Choice

**A, Generate and browse, decided by the Manager on the owner's behalf (experiment),** on 11 December 2026 ([decision 5](manager-decisions.md)). Both `generate_video` and `list_video_models` go live in this batch. It is the option the owner picked for DRAFT-7 on 6 December 2026.

Rejected, with the reasons:

- **B. Generate only:** the owner could not see which models, lengths and resolutions exist without first asking for a video, and the tool it saves is small.
- **C. Generate behind a switch:** it breaks the success line of a fake request accepted from the phone, and its reason (a live job that never finishes) is gone with the fixture completer (Q2).

## Notes for the Solutions Architect

- **DRAFT-15's four fix options** are in its draft, none chosen. The choice is yours. The success line above is the only product requirement on it.
- **DRAFT-16's three open choices** (which user runs the migrations, the table owner and grants, what the connection check proves) are in its draft and are yours. The batch is at the Batch Size Cap of 8: a higher score at the Spec Size Re-check sends a request back, DRAFT-7 first by the Intake's recommendation.
- **TASK-9's notes** carry decisions that still hold: the project's own OpenRouter fetch client ([decision record 0001](../../decisions/0001-openrouter-http-client.md)), the key-revision lock shared with TASK-6 (TASK-6's criterion 3 closes only with this evidence and TASK-10's), `list_video_models` built here, the price-driving options in `providerChooses`, and the four deferred health-review items.
- **The v1-shared-service assumptions that left with DRAFT-7** and return with it: assumption 2 (option D, the fixture completer), assumption 3 (live smoke checks of retry and capacity), the job half of assumption 7 (completion across a restart proven by integration tests, option A), and the live B2 read of assumption 5. Its [spec, section 1](../v1-shared-service/spec.md#1-where-this-comes-from) lists them.
