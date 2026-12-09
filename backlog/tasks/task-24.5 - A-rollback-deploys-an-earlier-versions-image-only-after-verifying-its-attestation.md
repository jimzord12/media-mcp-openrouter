---
id: TASK-24.5
title: >-
  A rollback deploys an earlier version's image only after verifying its
  attestation
status: In Progress
assignee: []
created_date: '2026-12-09T13:01:16Z'
updated_date: '2026-12-09T14:18:29Z'
labels: []
dependencies: []
parent_task_id: TASK-24
type: feature
ordinal: 66000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Task 5 of Milestone 2 (TASK-24). Spec 4.1 mode: rollback. Criterion P8, P12 for this path. Uses Milestone 1's verification command verbatim. Files: scripts/northflank-deploy.mjs, .github/workflows/release.yml (rollback job); tests: tests/northflank-deploy.test.mjs, tests/release-workflow.test.mjs.
Way: Contract First. Way Signals: 1 yes (the verification command is Milestone 1's contract); 2 yes (trust of the image deployed to production); 3 yes (a refused rollback is what the caller sees); 4 yes; 5 no.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The version's GHCR tag is resolved to a digest once; that digest is verified with gh attestation verify oci://<image>@<digest> --repo --signer-workflow <repo>/.github/workflows/release.yml --source-ref refs/tags/<version> --source-digest <commit>, and the revision label must equal the tag's commit, before any Northflank call. Proof: node --test tests/northflank-deploy.test.mjs, the gh arguments compared with Milestone 1's command
- [ ] #2 Refused before any change, one case each: no attestation, an attestation from another workflow or ref, a mismatched label, a matching label without a valid attestation. Proof: the same test
- [ ] #3 After verification: the read calls, the previous digest, the patch and resume and rollout as in deploy, with no checks, build or migration call. Proof: the same test, the call list
- [ ] #4 The rollback job runs the script and the smoke step with checks full and persist_from the version rolled back to, keeping only contents, packages and attestations read. Proof: tests/release-workflow.test.mjs
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Task start: commit 31d18ccb670ebd1ee19e2ade2407a0446709a0fb, 2026-12-09T14:18:29Z. The Engineers' worktrees start here too.
<!-- SECTION:NOTES:END -->
