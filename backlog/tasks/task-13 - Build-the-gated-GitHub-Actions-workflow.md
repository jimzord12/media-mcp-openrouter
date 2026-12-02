---
id: TASK-13
title: Build the gated GitHub Actions workflow
status: To Do
assignee: []
created_date: '2026-12-02T13:26:39Z'
updated_date: '2026-12-02T15:46:57Z'
labels: []
dependencies:
  - TASK-4
  - TASK-10
  - TASK-11
  - TASK-12
documentation:
  - docs/V1-SPEC.md
type: feature
ordinal: 13000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
GitHub Actions is enabled with read-only defaults and the repository has no existing workflow.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Standard public Linux runners perform strict types, lint, unit and integration tests and fresh and populated PostgreSQL 18 migrations.
- [ ] #2 Only verified commits build the Docker image. Environment approvals, release serialization and minimum token scopes protect deployment.
- [ ] #3 Migration failure blocks promotion. The workflow never submits a paid OpenRouter generation.
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
2026-12-02, owner decision: bring the pull-request checks forward, before TASK-6 (proposal docs/improvements/2026-12-02-pull-requests-have-no-automated-checks.md). Slice 1 on branch ci-pull-request-checks adds .github/workflows/ci.yml: Sites Worker tests, and for shared/ lint, typecheck, unit, integration on a PostgreSQL 18 service, and build, on every pull request and on main. Read-only token, no secrets, actions pinned by commit. The task stays To Do: the image build, environment approvals and release gating of criterion 2 still depend on TASK-10 to TASK-12.
<!-- SECTION:NOTES:END -->
