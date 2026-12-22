---
id: TASK-67.3
title: The real submitVideo sends one POST /videos
status: To Do
assignee: []
created_date: '2026-12-22T10:31:35Z'
labels:
  - batch:v1-video-submissions
dependencies: []
parent_task_id: TASK-67
ordinal: 186000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Task 3 of Milestone 3 (TASK-67), spec section 4.2, 'The provider's submitVideo: the real client', with the one real submission already made (real-submission.md; its model, settings and cost are copied into this Task's notes). The real client's placeholder is replaced; the video job service's refusal while the provider is openrouter goes, so lookup's path for a provider other than the fake can run and gets its test; the refusal replies for 403 and 413 are widened (decision 34). No request goes to openrouter.ai: every test uses a mocked fetch.
Task Way: Contract First (the project's default).
Way Signals: 1 yes: the request body and the answer mapping are the interface to OpenRouter, and the outcome type is what the job service reads. 2 yes: it is the call that spends a user's money, and it carries the user's key. 3 yes: each provider failure becomes an outcome and a reply the caller sees, and no error may carry the key or the body. 4 yes, but 1 to 3 rule Test First out. 5 no.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 V17, the request (spec 5): POST /videos under the fixed base, with exactly model, prompt, duration, resolution, aspect_ratio when chosen, generate_audio, and frame_images and input_references in the documented item shapes with base64 data URLs; redirect manual, no credentials, a 60-second timeout. Proof: unit with a mocked fetch, the body asserted field by field
- [ ] #2 V17, the answers (spec 5): a 202 and a 200 with a valid id and status are accepted; 400, 401, 402, 403, 404, 413 and 429 are refused; 499, 500, 503, another status, a timeout, a lost connection, a redirect, a non-JSON body, a 2xx without an id, with a 257-character id, or with a missing or unknown status are unknown; no body and no key in any error or log. Proof: unit with a mocked fetch, one case per status and per failure
- [ ] #3 The gate is open: with MEDIA_PROVIDER=openrouter and a mocked fetch, a request is reserved and submitted exactly once, an identical retry returns the job and sends nothing, and the fixture completer never runs for it; the placeholder and the 'not available yet' refusal are gone. Proof: integration through the job service and through createService with a mocked fetch
- [ ] #4 The refusal replies are widened (decision 34): a 413 says the request is too large, its prompt or its images; a 403 says the key was refused, a spending limit is reached, or the prompt was flagged; states, slots and the status mapping are unchanged. Proof: unit (video-job-reply.spec.ts)
<!-- AC:END -->
