---
id: TASK-50.1
title: >-
  A project tool runs through the project's install or its pinned scoped package
  (TASK-45)
status: Done
assignee: []
created_date: '2026-12-09T21:02:02Z'
updated_date: '2026-12-09T21:35:47Z'
labels: []
dependencies: []
parent_task_id: TASK-50
ordinal: 76000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Order TASK-45. File: docs/CONVENTIONS.md.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 docs/CONVENTIONS.md says a tool the project installs runs only through that part's install (a package script, or pnpm exec <tool> in shared/), or by its real, scoped package name pinned to the lockfile's version, never by a bare npx/pnpm dlx/npm exec <name>; a tool the project does not install (pnpm, skills) runs by its real name pinned to an exact version. Proof: Behaviour Check of TASK-45
- [ ] #2 It says a worktree or a copy gets its dependencies installed, as A new worktree says, before any check runs in it, and a check that cannot run until then is reported as not run. Proof: Behaviour Check of TASK-45
<!-- AC:END -->
