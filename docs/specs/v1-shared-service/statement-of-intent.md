# Statement of Intent: Release Batch v1-shared-service

Written by the Product Analyst from the Intent Interview with the owner, 6 December 2026. The batch holds DRAFT-7 (TASK-9), DRAFT-11 (TASK-13) and DRAFT-12 (TASK-15), as [the Planning Intake](planning-intake.md) records. Lines marked *(V1 spec)* come from [the approved V1 specification](../../V1-SPEC.md); the rest come from the owner's answers.

**Owner's yes:** given on 6 December 2026, to this text.

## Statement of Intent

- **Outcome:** the shared service runs on Northflank in fixture mode, deployed through a gated pipeline, and accepts generate-video jobs safely.
- **User:** the owner alone, through one test user, on Claude Android and Claude web.
- **Why now:** every later batch needs a live service and a working deploy pipeline, and deploy problems should show up early.
- **Success:**
  - From the phone, with Claude connected straight to the Northflank address (no tunnel), the existing tools work: the account, the OpenRouter key page, image uploads, the fixture video link.
  - A fake generate-video request is accepted, and a retry with the same request ID returns the same job. The job does not finish yet.
  - When length or resolution is missing, the tool does not submit: it replies with the options the model offers, so that Claude asks the owner first. The provider never chooses a price-setting option. The confirmed request goes under a new request ID, since reusing an ID with different inputs is rejected *(V1 spec, Decision 6)*.
  - The deploy ran only after the owner's yes: checks pass, the image is built from the tested commit, the migrations run in a private in-project job before the new version goes live, then the smoke tests run *(V1 spec, Decision 13 and section 5)*. The owner does not watch the deploy step by step.
- **Constraints:**
  - The fake provider only; no paid generation *(V1 spec, Decision 13)*.
  - $0 in shared infrastructure spend *(V1 spec)*.
  - One job per user and five in total, atomic; no app spending cap, daily quota or queue *(V1 spec, Decision 6)*.
  - No secrets in the repository *(V1 spec)*.
- **Out of scope:**
  - Jobs finishing, status and history, storage reclamation and real playback: DRAFT-8, DRAFT-9 and DRAFT-10, back in the Work Request Pool.
  - Access for anyone but the owner.
  - The production default models: fixture defaults for now *(V1 spec, Decision 10: the owner chooses them)*.
  - Narrowing the storage key, which the owner does before real users are let in.
  - ChatGPT Sites (TASK-3).

## Product options

Ways to meet the Statement of Intent. They differ in which tools the live service shows.

| Option | What it is | Gives | Costs |
|---|---|---|---|
| A. Generate and browse (recommended) | `generate_video` and `list_video_models` both live, as TASK-9's notes planned | The owner can ask Claude which models, lengths and resolutions exist before asking for a video, and Claude can answer the "what length?" question from the list | One more tool to build and test; small, because the catalog and validation already exist (TASK-7) |
| B. Generate only | `generate_video` alone; when something is missing or does not fit the model, its reply lists the compatible models and options | One tool less; the reply already must suggest compatible models *(V1 spec, Decision 10)* | No way to see what is on offer without first asking for a video; `list_video_models` moves to a later batch |
| C. Generate behind a switch | Both tools built and tested, but turned off on the live service until jobs can finish (DRAFT-8) | No live job that is accepted and never finishes | Breaks a success line the owner confirmed: no fake request is accepted on the live service from the phone. Choosing it means changing the Statement of Intent |

**Owner's pick:** pending.
