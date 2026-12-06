---
id: TASK-14
title: Verify Northflank and Backblaze readiness
status: Done
assignee: []
created_date: '2026-12-02T13:26:40Z'
updated_date: '2026-12-06T13:51:18Z'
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
- [x] #1 Read-only checks confirm service slots, deployment resources, private PostgreSQL TLS, spend and hard caps. Use no temporary production service slots for spikes.
- [x] #2 Verify private B2 bucket policy, lifecycle, scoped credentials, storage and egress using injected credentials. Prove versions can be deleted on disposable data.
- [x] #3 Record verified settings and gaps without exposing secrets. Confirm cost headroom and the approved release path.
- [x] #4 Write what this spike learned about Northflank and Backblaze B2 (criteria 1 to 3 and the earlier notes) into docs/NORTHFLANK-AND-B2.md, so an agent reproducing the project on a fresh clone need not rerun the spike: plan and limits, the settings checked and where each lives in the dashboard or CLI, the version-deletion proof's steps and commands, key capabilities needed, cost caps, gaps and the owner's decisions on them. Date each finding. No keys, private identifiers or local paths; point to .local/DEPLOYMENT.md for those.
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
2026-12-02 recheck: npx @northflank/cli@0.16.0 context ls still reports no contexts. Authenticated checks wait for the owner's private login.

Health review 2026-12-02, deployment hardening to settle here or in TASK-15: (1) rate limiting on /mcp and /admin (app-level limiter or Northflank ingress), because each well-formed token guess costs a database query; (2) refuse a production DATABASE_URL without TLS, or set ssl in connectDatabase; local Compose runs NODE_ENV=production without TLS, so this needs an explicit local exception; (3) pin base images by digest; (4) consider pnpm minimumReleaseAge; (5) decide whether public /readyz should return its reason.

2026-12-03, manager, read-only dashboard check in the owner's signed-in Chrome (no CLI context, nothing changed). Northflank: team jimzord12s-team on the Developer Sandbox plan; project default in Europe West (London); 0 services exist and the free project allows 2, so the media-mcp slot is free; no jobs or deployments. Addon media-postgres: PostgreSQL 18, Running, 1/1 instance, 0.2 vCPU / 512 MB, 6 GB NVMe with 47 MB used, TLS on, private networking only, HA off. Secret group media-mcp-storage: runtime only, restricted to 0 resources, 0 tags and 0 environments, 0 linked addons; its values were not opened. Billing: 0.00 USD used this period, 0.00 credits, billing health Healthy with an active payment method. GAP: the billing limit is 50 USD, not a zero hard cap, so metered spend up to 50 USD is possible; whether to lower it is the owner's decision. Backblaze: the dashboard asked for sign-in, so criterion 2 is still open.

2026-12-03, manager, Backblaze dashboard, read-only after the owner signed in. Bucket media-mcp-artifacts: Private, created 2 December 2026, endpoint s3.eu-central-003.backblazeb2.com, encryption enabled, Object Lock disabled, lifecycle Keep all versions, 0 files, 0 bytes, 0 snapshots. Caps: daily storage cap 0.00 USD (10 GB), daily download cap 0.00 USD (1 GB), Class B and Class C transactions 2,500 a day each, all at 0 used today, alerts to the owner's address. App key media-mcp-app: scoped to that bucket, no name prefix, no expiry. GAP: its capabilities are wider than the list, read, write and delete in the operator notes: it can also write bucket settings, lifecycle rules, encryption, logging, notifications and replication, and share files. A narrower key is the owner's decision, because it means a new secret. STILL OPEN for criterion 2: proof with injected credentials that file versions can be deleted on disposable data; with Keep all versions, the service must delete versions itself or storage only grows. The values of keys and secrets were not opened or recorded.

2026-12-03, owner's decision: keep the media-mcp-app key as it is for now. Narrow it before real users are let in.

2026-12-06, owner's decision: lower Northflank's billing limit to the smallest value Northflank allows until TASK-15 shows the real monthly cost, then set it just above that. The owner makes the change in the dashboard; the manager shows where in the next session and records the new value.

2026-12-06, manager: criterion 2 proven with the media-mcp-app key's values injected into the test process only (never printed). On a disposable prefix zz-task-14-version-proof-<UTC timestamp>/: PutObject probe.txt twice (200, two distinct version IDs); ListObjectVersions 2 versions, 0 delete markers; GetObject by each VersionId 200 with matching contents; DeleteObject with each VersionId 204; ListObjectVersions 0 versions, 0 delete markers; HeadObject 404. Read-only with the same key: versioning Enabled; no lifecycle rules (NoSuchLifecycleConfiguration; keep all versions); encryption AES256; ACL owner full control only; GetBucketPolicy and GetObjectLockConfiguration refused (403). b2 CLI: allPrivate, lifecycleRules [], file lock off. b2_authorize_account: the key also holds writeBuckets, writeBucketLifecycleRules and shareFiles (the known gap; owner keeps it until real users). It returns no allowed.buckets field and S3 ListBuckets is 403, though the dashboard shows the bucket restriction. No bucket setting was changed.
2026-12-06, manager: criterion 3: settings, caps, gaps and cost headroom recorded in docs/NORTHFLANK-AND-B2.md, with the approved release path from the spec (gated workflow TASK-13, in-project migration job, one media-mcp service, fixture-mode deploy TASK-15). B2 cannot spend: storage, download and transaction caps are at the free tier. Northflank billing limit: 50 USD; no control found on Billing Overview, Usage or Alerts.

2026-12-06, owner: Northflank has no way to block or lower spending; the billing limit stays at 50 USD. Workaround: the team's payment method is now a separate low-balance card (about 10 USD) kept for this purpose, so a charge cannot exceed it. Criterion 1 complete: slots, resources, private PostgreSQL with TLS and spend were checked read-only on 2026-12-03, and the cap is settled this way. No service slot was used for the spike.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Northflank and Backblaze B2 are ready for the fixture-mode deploy (TASK-15). Northflank: Developer Sandbox, the media-mcp service slot is free, PostgreSQL 18 is private with TLS. Spending cannot be capped in Northflank (50 USD limit), so the owner put a low-balance card on the account. B2: the bucket is private, versioned, encrypted, with free-tier caps so it cannot spend; deleting every version by ID was proven on disposable data. Known gap: the app key is wider than needed; narrow it before real users. Findings for reproduction: docs/NORTHFLANK-AND-B2.md.
<!-- SECTION:FINAL_SUMMARY:END -->
