---
id: TASK-10
title: Process video completion in the background
status: To Do
assignee: []
created_date: '2026-12-02T13:26:39Z'
updated_date: '2026-12-02T16:16:11Z'
labels: []
dependencies:
  - TASK-9
documentation:
  - docs/V1-SPEC.md
type: feature
ordinal: 10000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
A user should be able to disconnect while the shared service polls and copies video.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 In-process polling defaults to 30 seconds. Durable leases and bounded retries resume safely after restart and worker overlap.
- [ ] #2 An unattended fake job completes and becomes retrievable with no client requests. Unknown or expired provider responses are handled explicitly.
- [ ] #3 Persist only validated output through bounded streaming to a private object. Status tools read durable state.
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Health review 2026-12-02, deferred to this task: (1) main.ts owns start and stop of the poller with an ordered shutdown, and createApp returns { app, close } instead of Object.assign; add a shutdown test (the order was changed on 2026-12-02 so open MCP streams are ended before waiting for the HTTP server, verified only by the Compose restart checks); (2) scope the MCP event bus by user and close streams on revocation before any notification is published.

From TASK-6 (2026-12-02): background processing must read the key through the job-side read by (user, revision), which does not consult the MCP token or user status. Prove with a test that a job accepted before its user's token is revoked still polls and completes with the recorded key revision, while the revoked user's MCP and settings access stays refused. TASK-6 criterion 3 is closed only with this evidence and TASK-9's.
<!-- SECTION:NOTES:END -->
