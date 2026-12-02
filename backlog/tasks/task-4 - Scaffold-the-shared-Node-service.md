---
id: TASK-4
title: Scaffold the shared Node service
status: To Do
assignee: []
created_date: '2026-12-02T13:26:37Z'
labels: []
dependencies:
  - TASK-1
documentation:
  - docs/V1-SPEC.md
type: feature
ordinal: 4000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Build the separate Northflank target alongside the existing Sites Worker. Verify the approved dependency stack before feature development.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Node 26 and pnpm build the Docker and Compose service with strict TypeScript 7, Hono, MCP SDK, Drizzle, Zod, Pino and Vitest.
- [ ] #2 A disposable PostgreSQL 18 instance applies a versioned migration, passes readiness and preserves data across restart.
- [ ] #3 Synthetic MCP initialization and capability discovery pass. The Worker baseline still passes.
<!-- AC:END -->
