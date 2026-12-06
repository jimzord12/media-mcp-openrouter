---
id: TASK-9
title: Reserve video submissions atomically
status: To Do
assignee: []
created_date: '2026-12-02T13:26:38Z'
updated_date: '2026-12-06T07:53:14Z'
labels: []
dependencies:
  - TASK-2
  - TASK-6
  - TASK-7
  - TASK-8
documentation:
  - docs/V1-SPEC.md
type: feature
ordinal: 9000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Persist request identity and reserve generation slots in PostgreSQL before issuing any provider request.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 One per user and five total are configurable and atomic. Concurrent duplicate requests converge and differing payloads conflict.
- [ ] #2 Fake submissions cover text, frames, references and held reservations after lost responses. Restarts and retries never duplicate a possible provider charge.
- [ ] #3 OpenRouter alone decides spending. There is no app spending cap, daily generation quota or queue.
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Health review 2026-12-02, deferred to this task: (1) add db/errors.ts with one pgErrorCode helper that walks DrizzleQueryError.cause, replacing the hand casts in users/service.ts and logger.ts; (2) let services accept a transaction executor so admission can be atomic; (3) decide how status enums are stored (text plus CHECK recommended) before the job table; (4) report refusals by throwing exposed AppError, as users and fixture jobs now do.

From TASK-6 (2026-12-02): the OpenRouter key change runs an injected active-job check inside its transaction after SELECT ... FOR UPDATE on the users row. The job reservation here must lock the same users row (FOR UPDATE or FOR SHARE) in the reservation transaction, record the key revision the job was submitted with, and replace the production active-job check (which reports none until now) with a query over active openrouter jobs. Prove with a test that a key change is refused while a job is reserved or active, and that a concurrent reservation and key change serialize. TASK-6 criterion 3 is closed only with this evidence and TASK-10's.

From TASK-7 (manager decision, 2 December 2026): the read-only MCP tool that lists video models and their options (list_video_models) is built here with the generate tool, after TASK-2 settles the tool contract. TASK-7 delivers the catalog, cache and validation modules it reads from; see docs/MODELS.md.

From TASK-7 review (3 December 2026): resolveVideoRequest leaves duration, resolution and aspect ratio out when the user did not choose them and lists them in providerChooses. Duration and resolution drive the price, so the generate tool must require, or confirm with the user, every entry in providerChooses (duration at least) before it submits. An explicit generateAudio false is accepted on every model, but some models always include audio (probably google/gemini-omni-1.1-flash and 1.2-flash, see docs/MODELS.md): the tool should tell the user that a silent result is not guaranteed.

2026-12-06, owner's decision: OpenRouter is called through the project's own fetch client, not @openrouter/sdk. Add the video calls (submit, poll, download) to shared/src/openrouter/client.ts with its protections (fixed base, no redirects, timeout, no provider body in errors), and take request shapes from OpenRouter's API documentation. The reasons, and notes on OpenRouter's multimedia-explorer example app (useful request fields; its README and code disagree on the endpoint paths), are in docs/decisions/0001-openrouter-http-client.md.
<!-- SECTION:NOTES:END -->
