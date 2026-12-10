---
id: TASK-25.5
title: The lint check refuses an unpinned base image in the Dockerfile
status: In Progress
assignee: []
created_date: '2026-12-10T23:08:56Z'
updated_date: '2026-12-10T23:51:22Z'
labels: []
dependencies: []
parent_task_id: TASK-25
type: feature
ordinal: 103000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Task 5 of Milestone 3 (TASK-25). Spec 4.2 'Deployment hardening', row 'Pinned base images'. Criterion L2. Files: shared/Dockerfile, shared/scripts/lint.mjs, a new pin-check module beside it, fixture Dockerfiles; tests: a new shared/tests/unit/dockerfile-pins.spec.ts. The base image is pinned by its multi-arch index digest. The image build itself is checked by the Release workflow's Build image job after the merge, not in this session.
Way: Contract First. Way Signals: 1 yes (the check's module is called by lint.mjs and by its tests); 2 no; 3 no; 4 yes; 5 no.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Every FROM in shared/Dockerfile that names an image names it by @sha256 digest, and the # syntax= line is gone. Proof: pnpm run lint
- [ ] #2 The check fails on an image FROM without a digest (tag only, or none) and on any # syntax= line. Proof: shared/tests/unit/dockerfile-pins.spec.ts, one fixture each
- [ ] #3 The check passes a FROM that names an earlier stage (FROM base AS build), with or without --platform. Proof: the same spec
- [ ] #4 pnpm run lint fails when shared/Dockerfile breaks the rule, naming the line. Proof: the same spec runs the check on the real file and on a broken copy
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Task start: commit 5c8cbae51689180a65fc73a7b1c61052cb23e987, 2026-12-10T23:51Z (UTC).
<!-- SECTION:NOTES:END -->
