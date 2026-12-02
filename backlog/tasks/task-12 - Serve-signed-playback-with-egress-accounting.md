---
id: TASK-12
title: Serve signed playback with egress accounting
status: To Do
assignee: []
created_date: '2026-12-02T13:26:39Z'
updated_date: '2026-12-02T14:13:00Z'
labels: []
dependencies:
  - TASK-10
  - TASK-11
documentation:
  - docs/V1-SPEC.md
type: feature
ordinal: 12000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The owner approved short-lived app-signed URLs to enforce download budgets across Northflank and B2.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Authorization or scoped signed playback links support correct byte ranges and expire. Deleting a video and revoking access block retrieval.
- [ ] #2 Use inline playback where verified and a browser download fallback. Meter byte ranges and full reads before serving to stay within separate caps.
- [ ] #3 Fixture checks cover cross-user denial, range errors, expiration and repeated requests.
- [ ] #4 Tests verify media ownership is scoped: one user cannot play, download, list or delete another user's video, through signed links, authorized routes or the MCP tools. (Moved from TASK-5 criterion 3.)
<!-- AC:END -->
