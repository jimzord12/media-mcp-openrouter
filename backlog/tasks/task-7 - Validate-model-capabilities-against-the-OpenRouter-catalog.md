---
id: TASK-7
title: Validate model capabilities against the OpenRouter catalog
status: To Do
assignee: []
created_date: '2026-12-02T13:26:38Z'
labels: []
dependencies:
  - TASK-4
documentation:
  - docs/V1-SPEC.md
type: feature
ordinal: 7000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Users choose a model explicitly or use an owner-configured default for the input mode. The production default IDs still need the owner's selection.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Catalog refresh validates supported text, first and last frames, multiple image references, and duration, resolution, aspect and audio settings.
- [ ] #2 Unsupported combinations fail before submission and offer compatible models without substitution. Unknown capability combinations fail clearly.
- [ ] #3 Fixture defaults cover tests. Record cache behavior, verified live schema and candidate model IDs without paid requests.
<!-- AC:END -->
