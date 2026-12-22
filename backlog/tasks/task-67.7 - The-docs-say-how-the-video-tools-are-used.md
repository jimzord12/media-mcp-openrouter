---
id: TASK-67.7
title: The docs say how the video tools are used
status: To Do
assignee: []
created_date: '2026-12-22T10:31:38Z'
updated_date: '2026-12-22T10:32:08Z'
labels:
  - batch:v1-video-submissions
dependencies:
  - TASK-67.4
  - TASK-67.5
parent_task_id: TASK-67
ordinal: 190000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Task 7 of Milestone 3 (TASK-67), spec section 4.4's runbook text for the video tools, and the brief's README item. docs/DEPLOY.md: the sentence 'The smoke user needs no OpenRouter key' is replaced by 'The smoke user needs no real OpenRouter key: smoke check 13 stores a fake-format one.', and the phone check (L7) gains three steps after the upload. README.md describes generate_video and list_video_models for a user. V20 itself is proven in Release.
Task Way: Build then Test. Looser than the default because the Task writes prose: the spec gives the runbook's sentences, and the README's wording exists only once it is written.
Way Signals: 1 no: documents, read by people. 2 no: the phone check's key is a fake-format one the text says never to replace with a real key; the Task runs nothing. 3 no. 4 no: the README's text cannot be asserted before it is written. 5 yes: prose that only describes finished parts.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The runbook's smoke-user sentence is the spec's (4.4), and the old sentence is gone. Proof: tests/deploy-runbook.test.mjs
- [ ] #2 The phone check (L7) has the three new steps after the upload: store a fake-format key on the owner's own user through the settings link, never a real key; generate_video with a short prompt, a duration and a resolution from list_video_models is accepted; the same request_id returns the same job; the owner tells the Manager which passed. Proof: tests/deploy-runbook.test.mjs
- [ ] #3 README.md tells a user what generate_video and list_video_models do, as the tools now behave: the request ID, images by upload reference, the options reply, fake mode, and that a real job's video cannot be retrieved yet. Proof: a root test that asserts both tool names and those facts; node scripts/check-links.mjs
<!-- AC:END -->
