---
id: TASK-67.4
title: list_video_models lists the offered models
status: To Do
assignee: []
created_date: '2026-12-22T10:31:36Z'
labels:
  - batch:v1-video-submissions
dependencies: []
parent_task_id: TASK-67
ordinal: 187000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Task 4 of Milestone 3 (TASK-67), spec section 4.3, list_video_models: a read-only tool with an optional model input. It lists the catalog models offered for prompt-to-video, each with its frame roles, durations, resolutions, aspect ratios, audio flag, whether and how many reference images it accepts (from the model policy), and which input modes it is the configured default for; no prices. It is the eleventh tool, so TOOL_NAMES in shared/scripts/smoke-live.mjs and the ordered list in app.spec.ts change in the same commit.
Task Way: Contract First (the project's default).
Way Signals: 1 yes: a new tool schema and reply, which outside clients and the phone check use. 2 no. 3 yes: the refusal of a model that is not offered, and the 503 when the catalog has no usable copy, are what the caller sees. 4 yes, but 1 and 3 rule Test First out. 5 no.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 V18, the list (spec 5): the tool lists exactly the models generate_video accepts for prompt-to-video, each with its options, its reference capability and the input modes it is the default for, and no price. Proof: unit on the fake catalog and on the recorded fixture openrouter-video-models.json; tool-level integration through MCP
- [ ] #2 V18, one model (spec 5): with model, only that model; a model that is not offered is refused; with no usable catalog copy, the existing 503 refusal. Proof: tool-level integration
- [ ] #3 Both tools are listed (V19's first half): list_video_models is the eleventh tool, read-only (readOnlyHint true), with one flat input. Proof: app.spec.ts's ordered list and smoke-live.spec.ts's check 5 pass with 11 tools
<!-- AC:END -->
