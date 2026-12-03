---
id: TASK-14
title: Verify Northflank and Backblaze readiness
status: In Progress
assignee: []
created_date: '2026-12-02T13:26:40Z'
updated_date: '2026-12-03T17:43:33Z'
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

2026-12-03, manager, read-only dashboard check in the owner's signed-in Chrome (no CLI context, nothing changed). Northflank: team jimzord12s-team on the Developer Sandbox plan; project default in Europe West (London); 0 services exist and the free project allows 2, so the media-mcp slot is free; no jobs or deployments. Addon media-postgres: PostgreSQL 18, Running, 1/1 instance, 0.2 vCPU / 512 MB, 6 GB NVMe with 47 MB used, TLS on, private networking only, HA off. Secret group media-mcp-storage: runtime only, restricted to 0 resources, 0 tags and 0 environments, 0 linked addons; its values were not opened. Billing: 0.00 USD used this period, 0.00 credits, billing health Healthy with an active payment method. GAP: the billing limit is 50 USD, not a zero hard cap, so metered spend up to 50 USD is possible; whether to lower it is the owner's decision. Backblaze: the dashboard asked for sign-in, so criterion 2 is still open.
<!-- SECTION:NOTES:END -->
