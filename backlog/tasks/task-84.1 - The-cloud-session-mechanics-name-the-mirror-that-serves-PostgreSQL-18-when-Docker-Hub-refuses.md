---
id: TASK-84.1
title: >-
  The cloud-session mechanics name the mirror that serves PostgreSQL 18 when
  Docker Hub refuses
status: To Do
assignee: []
created_date: '2026-12-11T22:40:31Z'
updated_date: '2026-12-11T22:42:40Z'
labels: []
dependencies: []
parent_task_id: TASK-84
ordinal: 150000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Order TASK-68. File: docs/project/claude-code.md ("In a cloud session", the paragraph on the Docker daemon and the integration tests' database). One principle: a refusal the project has already met has its way on written down, so no session asks again.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 "In a cloud session" says that when Docker Hub refuses the pull of postgres:18, the session pulls mirror.gcr.io/library/postgres:18, the same official image, and starts the integration tests' database from it, without asking the Manager. Proof: the place in the file; Proven by Observation (plan)
- [ ] #2 It says what the session records when it used the mirror: the image reference with its digest, and the server's SELECT version(). Proof: the place in the file
- [ ] #3 The integration tests go to the Manager only when the mirror refuses too. Proof: the place in the file
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Task Check: the Team lead read the diff against order TASK-68. Criteria 1 to 3 are met by the three sentences added to the paragraph on the Docker daemon in docs/project/claude-code.md, "In a cloud session". check-links: all resolve. Implementer: 20,071 tokens, 7 tool calls, 19 s.
<!-- SECTION:NOTES:END -->
