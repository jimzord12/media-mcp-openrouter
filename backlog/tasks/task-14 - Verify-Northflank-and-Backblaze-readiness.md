---
id: TASK-14
title: Verify Northflank and Backblaze readiness
status: To Do
assignee: []
created_date: '2026-12-02T13:26:40Z'
updated_date: '2026-12-02T14:41:10Z'
labels: []
dependencies:
  - TASK-1
documentation:
  - docs/V1-SPEC.md
type: spike
ordinal: 14000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Use the existing project, PostgreSQL addon and B2 bucket from the local operator notes. The CLI has no authenticated context at the handoff.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Read-only checks confirm service slots, deployment resources, private PostgreSQL TLS, spend and hard caps. Use no temporary production service slots for spikes.
- [ ] #2 Verify private B2 bucket policy, lifecycle, scoped credentials, storage and egress using injected credentials. Prove versions can be deleted on disposable data.
- [ ] #3 Record verified settings and gaps without exposing secrets. Confirm cost headroom and the approved release path.
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
2026-12-02 recheck: npx @northflank/cli@0.16.0 context ls still reports no contexts. Authenticated checks wait for the owner's private login.

Health review 2026-12-02, deployment hardening to settle here or in TASK-15: (1) rate limiting on /mcp and /admin (app-level limiter or Northflank ingress), because each well-formed token guess costs a database query; (2) refuse a production DATABASE_URL without TLS, or set ssl in connectDatabase; local Compose runs NODE_ENV=production without TLS, so this needs an explicit local exception; (3) pin base images by digest; (4) consider pnpm minimumReleaseAge; (5) decide whether public /readyz should return its reason.
<!-- SECTION:NOTES:END -->
