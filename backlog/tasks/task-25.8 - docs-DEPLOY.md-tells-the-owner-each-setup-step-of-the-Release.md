---
id: TASK-25.8
title: docs/DEPLOY.md tells the owner each setup step of the Release
status: Done
assignee: []
created_date: '2026-12-10T23:08:57Z'
updated_date: '2026-12-11T00:36:37Z'
labels: []
dependencies: []
parent_task_id: TASK-25
type: feature
ordinal: 106000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Task 8 of Milestone 3 (TASK-25). Spec 4.2 'The setup runbook'. Criteria L7 and L10 (their Delivery parts: the Smoke Proof Walk row and the connection-check row). Files: docs/DEPLOY.md (new); tests: a new root test tests/deploy-runbook.test.mjs. Milestone 3's Review compares its names with release.yml and the deploy script.
Way: Build then Test. Way Signals: 1 no (it adds no interface; it copies names others own); 2 no (it describes secret entry, it handles none); 3 no; 4 partly (the verbatim names and the no-identifier rule can be tested first, the instructions cannot); 5 yes (most of its worth is prose a test cannot judge), so Build then Test is allowed.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 It holds each row of spec 4.2's runbook table, in Release order, with who does it. Proof: the Review reads it against the spec
- [x] #2 It names the Environment's secrets, RELEASE_ACTORS, the dispatch inputs and rollback's verification command exactly as release.yml and the deploy script do. Proof: tests/deploy-runbook.test.mjs reads both files
- [x] #3 It forbids DATABASE_ALLOW_PLAINTEXT and UPLOAD_STORAGE_ALLOW_MEMORY on Northflank, and names the connection check command and its expected output. Proof: the same test
- [x] #4 It holds no identifier, address, digest or secret. Proof: the same test (no URL host but documentation placeholders, no sha256 value, no token-shaped string)
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Task start: commit b3d395061827a973927de111c9ef724cf63855ba, 2026-12-11T00:29Z (UTC).

Build then Test, no Referee. Test: tests/deploy-runbook.test.mjs, 15 tests, 8 of them broken copies of the runbook showing each check fails. The Team lead read the whole runbook for identifiers: placeholders only. Criterion 1 is also the Review's.
<!-- SECTION:NOTES:END -->
