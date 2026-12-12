---
id: TASK-66.6
title: generate_video accepts text requests through MCP
status: In Progress
assignee: []
created_date: '2026-12-12T00:53:46Z'
updated_date: '2026-12-12T02:33:51Z'
labels:
  - batch:v1-video-submissions
dependencies:
  - TASK-66.5
  - TASK-66.4
parent_task_id: TASK-66
ordinal: 167000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Task 6 of Milestone 2 (TASK-66), spec section 4.3, generate_video for text requests, and steps 2, 3 and 9 of section 4.2. The tool is registered with one flat strict input. It returns an existing job first; then reads the catalog (the model catalog cache and the model policy are wired into the service here) and resolves the model and settings or refuses with the compatible models; then confirms the price; then reserves and submits through the video_jobs service; then replies. generate_video joins smoke check 5's tool list (TOOL_NAMES, 10 tools) and the ordered list in app.spec.ts. The input has no images field until Milestone 3 adds it, so the strict schema refuses a request that carries one. Files: shared/src/videos/tools.ts or a new tool file beside it, shared/src/mcp/server.ts, shared/src/app.ts, shared/src/service.ts, shared/scripts/smoke-live.mjs; tests under shared/tests/.
Task Way: Contract First (the project's default).
Way Signals: 1 yes: a tool schema and its replies, which outside clients and Milestone 3's smoke checks use. 2 yes: the price confirmation is what stops an unconfirmed cost, and V22 rests on database permissions. 3 yes: every refusal reply is what the caller sees. 4 yes, but 1 to 3 rule Test First out. 5 no.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The tool is listed and accepts (spec 4.3): generate_video is the tenth tool, with one flat strict input and no anyOf; a confirmed text request is accepted and the reply holds request_id, status, model, whether the model was the default, the settings, created_at, that it is a fixture job that completes 5 seconds after acceptance and makes no video, and, when the aspect ratio was left out, that the provider chooses it. Proof: tool-level integration through MCP; app.spec.ts's ordered list and smoke-live.spec.ts's check 5 pass with 10 tools
- [ ] #2 Refused before any reservation (the Milestone Map, row 2: the text case of V1, and the provider gate): a model, setting or combination the catalog does not support is refused with the compatible models, and a request while the provider is openrouter is refused; each reply says nothing was reserved or submitted. Proof: tool-level integration through MCP, each case asserting no video_jobs row and no fake call
- [ ] #3 V9 (spec 5): missing duration or resolution reserves nothing and returns the options; a model that declares no resolutions is refused with that reason instead. Proof: tool-level integration through MCP, two cases: without a duration, the reply lists the model's durations and resolutions and says nothing was reserved, with no row and no fake call; on a fixture model whose resolutions is null, refused with that reason, no options reply, no row, no fake call
- [ ] #4 V10 (spec 5): the audio warning appears exactly when audio is not requested and the model's audio flag is not false. Proof: tool-level tests on fixture/frame-video (warning), fixture/first-frame-video (flag null: warning) and fixture/text-video (no warning)
- [ ] #5 V22 (spec 5): the service's restricted database user can write and read video_jobs after a migration run as the migration user. Proof: integration against PostgreSQL 18 in Milestone 1's setup (tests/support/database-roles.ts): after the migrations and grants, a fake job is accepted through the service on the restricted role's DATABASE_URL, and its row is read back
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Task start: commit 877a304 on task-66-fake-text-video-jobs, 2026-12-12T02:33:50Z.
<!-- SECTION:NOTES:END -->
