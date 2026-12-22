---
id: TASK-67.2
title: generate_video accepts images through MCP
status: To Do
assignee: []
created_date: '2026-12-22T10:31:35Z'
labels:
  - batch:v1-video-submissions
dependencies:
  - TASK-67.1
parent_task_id: TASK-67
ordinal: 185000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Task 2 of Milestone 3 (TASK-67), spec section 4.3's images field and section 4.2 step 2: generate_video takes up to 18 upload references, inspects each (the user's own, unclaimed, unexpired), lets each upload's recorded role decide its use, resolves the model and settings from the roles, and on an unavailable upload looks the request ID up once more before it refuses. createService takes an optional provider client (decision 35), so a test or a walk counts submissions through the real wiring.
Task Way: Contract First (the project's default).
Way Signals: 1 yes: a tool's input schema and replies, which outside clients and smoke check 15 use, and an option of createService. 2 yes: it decides what a paid request contains, and reads users' uploads. 3 yes: each refusal reply is what the caller sees. 4 yes, but 1 to 3 rule Test First out. 5 no.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 V1, accepted (spec 5): a text request, first and last frames, and references each reach the fake provider with the right roles and bytes; images is optional, at most 18 references of at most 512 characters each, in one flat strict input with no anyOf. Proof: tool-level integration through MCP, one accepted request per input mode, asserting what the fake received
- [ ] #2 V1, refused (spec 5): an unsupported model, input or combination, and an upload reference that is unavailable, are refused before any reservation, with the compatible models where a model or setting is the reason; the reply says nothing was reserved or submitted. Proof: tool-level integration, each case asserting no video_jobs row, no fake call and the upload still unclaimed
- [ ] #3 V4 (spec 5): 5 concurrent calls with one request ID and one input give one row and one fake call; the same with one uploaded image, the second call held by a test hook until the first has claimed the upload, returns the first job and not 'upload unavailable'; another prompt, or other images, under that ID is a conflict. Proof: integration with the forced interleaving
- [ ] #4 createService takes an optional openRouter in ServiceResources, beside fetch, uploadObjects and now, and uses it in place of the client it would select; main.ts never passes it (decision 35). Proof: integration through createService with a recording fake; a unit or reading check that main.ts passes none
- [ ] #5 The reply for a job with images shows its input mode, and the tool's description says how images are given. Proof: tool-level integration on the reply; app.spec.ts on the listing
<!-- AC:END -->
