---
id: TASK-67.7
title: The docs say how the video tools are used
status: In Progress
assignee: []
created_date: '2026-12-22T10:31:38Z'
updated_date: '2026-12-22T12:27:09Z'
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

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Task start: commit 400a8fc (the Milestone's branch after TASK-67.6), 2026-12-22T12:23Z. Build then Test: one Implementer writes the text and its tests. Added to it from earlier Tasks' checks: docs/DEPLOY.md's line on which smoke checks a link on another origin fails (TASK-67.5), and docs/MODELS.md's and docs/SETTINGS.md's lines that the open provider gate, the images and list_video_models make untrue (TASK-67.3, 67.4).

## Task Check (Team lead, 2026-12-22)

Build then Test: one Implementer wrote the text, then its tests (commit 9d3f2bb on its own branch); no Tester and no Referee. The Team lead read the whole documentation diff against spec 4.4 and the code: the smoke-user sentence is the spec's, word for word; the phone check holds the three new steps after the upload, with 'never a real key' and what the owner tells the Manager; the PUBLIC_ORIGIN row names checks 8, 9, 11 and 15, with 16 and 17 by dependence and 13 when no key is stored, as CHECKS and its needs field in the smoke script have it; the README's new section and the lines changed in docs/MODELS.md and docs/SETTINGS.md say what the tools now do. It ran in the Milestone's checkout: npm test at the root (2273 of 2273) and node scripts/check-links.mjs (883 files, 1832 links, all resolve). Nothing under shared/ changed, so its checks were not run.

Each criterion's proof: #1 and #2 tests/deploy-runbook.test.mjs (four new tests, one of them feeding broken copies of the runbook that must be caught); #3 tests/readme-video-tools.test.mjs (seven tests, one for each fact) and the link check. The Implementer ran all eleven before writing any text and saw each fail for the missing phrases.

Decisions taken: the phone check became a list in order, so it can be followed on a phone, with two clarifications to the spec's repeat step ('and nothing else changed', 'the same created_at'); one sentence was added to docs/SETTINGS.md, that a job OpenRouter accepted stays active because the service does not follow a real job to its end yet, since the open provider gate makes the page's 'a running job' misleading without it; shared/.env.example is unchanged.

Left for later Steps: older test names in tests/deploy-runbook.test.mjs carry Task IDs, against 'Test names' in the conventions (Milestone Tidying).
<!-- SECTION:NOTES:END -->
