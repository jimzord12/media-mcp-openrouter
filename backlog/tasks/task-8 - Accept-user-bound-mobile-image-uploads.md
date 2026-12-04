---
id: TASK-8
title: Accept user-bound mobile image uploads
status: Done
assignee:
  - '@task-8-lead'
created_date: '2026-12-02T13:26:38Z'
updated_date: '2026-12-04T21:18:40Z'
labels: []
dependencies:
  - TASK-5
  - TASK-7
documentation:
  - docs/V1-SPEC.md
type: feature
ordinal: 8000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Claude custom connector file transfer is limited. The owner approved a small mobile fallback even if some native cases work.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Short-lived user-bound links accept bounded PNG, JPEG and WebP files and assign first frame, last frame and reference roles.
- [x] #2 The user gets input references that cannot be used by another account. Invalid content, oversize files and unsafe URLs are rejected.
- [x] #3 Unclaimed and consumed inputs are cleaned up. Preserve verified native transfer paths when available and record any limitations.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Validate bounded PNG, JPEG and WebP content with synthetic images. 2. Implement account-owned temporary storage, expiring grants, reference resolution and cleanup with database integration tests. 3. Expose mobile upload link through authenticated MCP and an upload page, exercise end-to-end fake flow and document client evidence. 4. Test edge cases, polish, independently review and verify the full suite and Compose before opening the PR.

Run the four mutation-runner improvements assigned by the manager in upstream TASK-8 notes before the tester and reviewers. The two upload slices had landed locally before those notes reached the pilot.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
2026-12-03, manager: the first slice of this task is the four follow-ups to the mutation runner from docs/improvements/2026-12-03-mutation-runner-follow-ups.md: a --skip-test option, the names of the killing tests in each killed line, one line printed as each mutation finishes, and a header sentence on writing the list as a .json file or a single-quoted here-string. The tester and reviewers of this task then use the improved runner.

The slice changes the script only. Once it is merged, the manager, not the team lead, replaces the interim instruction in the tester profile (mark a failing test as skipped by hand while mutating) with the --skip-test option, through the agent docs review. The owner accepted on 2026-12-03 that the tester and reviewer profiles follow the runner, and the manager reports the edit at the task's milestone.

Assumptions: only authenticated shared users can issue grants. Opaque references carry no image URL. Shared native transport remains unverified pending TASK-2. TASK-9 owns paid admission.

Manager approved exact-pinned sharp for safe bounded decoding and AWS SDK S3 client for private transient media with version-specific cleanup. PostgreSQL holds only ownership, grant and lifecycle metadata. Fake mode uses private synthetic objects without cloud credentials. System-wide reclamation belongs to TASK-11.

Baseline before product changes: 28 root Worker/profile tests and 87 shared PostgreSQL integration tests passed. The root suite covers transport of exact image bytes through the existing Sites fixture.

Manager approved a provisional authenticated MCP inspection path that resolves account-owned references to upload metadata only. TASK-9 can call the service-level consume operation once a durable job no longer needs the object. Keep mobile_fixture unchanged, and reject URL-shaped input without fetching.

Fake object bytes are process-local. Manager approved documenting that fixture limitation and testing service recreation against the same fake store and durable PostgreSQL. Missing objects after a fake process restart must fail safely and expired metadata must clear. Live storage uses private S3 versions.

The interrupted storage slice resumed with the original engineer. 108 focused storage/configuration tests, 588 shared unit tests, 87 PostgreSQL integration tests, lint and typecheck passed. PR 20 addresses the toolchain and commit-identity setup issues encountered in this task.

Manual and container evidence: desktop Chromium at a 390 by 844 viewport posted a synthetic 12 by 8 PNG selected as last_frame. No horizontal overflow; fragment stripped from the location, receipt returned and verified via authenticated MCP. This is a desktop browser check; native shared attachments remain for TASK-2. Compose smoke passed all 25 checks on PostgreSQL 18 with five migrations; compiled Linux runtime also decoded PNG, JPEG and WebP and preserved the original bytes.

Tester found a second JPEG could follow the first top-level image. The new framing check preserves progressive JPEGs and embedded thumbnails and rejects trailing images. Unit and integration suites passed 596 and 102 tests. The tester's mutation run caught all 23 changes, including byte limits, grant validity, ownership, claim and release, and exact-version cleanup, with zero survivors, invalid cases, or runner errors. The runner's own two-case proof killed both with all tests enabled; excluding the byte-limit test produced exactly its expected survivor.

Round 1 requested changes. Three Required findings: refuse disabled storage before issuing or spending a grant, validate a single primary WebP image chunk, and prove that simultaneous cross-account reservations cannot exceed the transient byte cap. Six of seven review mutations were detected, while removing the global reservation lock survived. Correcting all three for a fresh review.

Round 1 corrections: disabled live storage refuses link issuance and existing-link submission before spending the grant or reserving bytes. WebP validation checks complete chunk framing and exactly one static primary image while retaining extended static metadata and alpha. A PostgreSQL synchronization gate now overlaps reservations for two accounts with room for one image, and asserts one success and one 429. Full shared lint, typecheck, 605 unit and 106 integration tests passed.

Round 2 confirmed all three earlier findings fixed and caught all eight independent mutations, including removal of the quota lock. A new Critical finding remains: an expired or incomplete input could be treated as reclaimed by a different storage target, freeing its reservation while the original object still existed. Reserving with a stable storage target identity and validating it during reads and reclamation is in progress.

Round 2 correction: upload reservations record their storage namespace before any PUT. The service matches the configured target before inspecting, reading, claiming or reclaiming a record. Changed or disabled storage preserves pending and finalized obligations and their reserved bytes. The original target can resume cleanup, including after credential rotation. Migration 0005 retains early development records with an unknown namespace for operator reconciliation and preserves existing TASK-7 data. Tests passed for clean and populated migration paths, 606 unit tests and 110 PostgreSQL integration tests.

Round 3 APPROVE on 4f6f213: zero Critical, Required and Optional findings; two FYIs confirm earlier corrections. All three criteria proven by independent review. Nine of nine independently chosen mutations caught. Final verification: root 28 tests, shared 606 unit and 110 PostgreSQL integration tests, lint with five canaries, typecheck, build and Drizzle migration checks passed. Final Compose smoke passed all 25 checks on PostgreSQL 18.7, recording all six migrations; compiled Linux runtime preserved PNG, JPEG and WebP bytes. Desktop Chromium at 390 by 844 uploaded a synthetic last frame and authenticated MCP inspection resolved it on the final implementation.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Added account-bound, single-use mobile image links and reference inspection for bounded PNG/JPEG/WebP, with PostgreSQL ownership and reservations tied to the private storage target. Verified desktop Chromium upload at mobile width, 606 unit, 110 integration, 28 Sites/profile and 25 Compose checks; three independent reviews culminated in approval. Native shared attachments remain TASK-2, durable video consumption TASK-9, live storage readiness TASK-14.
<!-- SECTION:FINAL_SUMMARY:END -->
