---
id: TASK-23.4
title: >-
  A push to a Batch Branch builds a checked, attested, self-verified build-SHA
  image
status: In Progress
assignee: []
created_date: '2026-12-07T21:04:16Z'
updated_date: '2026-12-07T21:26:28Z'
labels: []
dependencies: []
parent_task_id: TASK-23
ordinal: 29000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Task 4 of Milestone 1 (TASK-23). Spec 4.1, What starts a run (the push row), the build of mode deploy step 2 as far as it applies to a push; P2, P5 and P6 for the push run. It fixes the attestation verification command and its flags, which Milestone 2 uses verbatim. Files: .github/workflows/release.yml (new, push trigger only); tests: tests/release-workflow.test.mjs. The live run is Task 7's.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 release.yml runs on a push to batch/** only: a job calls ci.yml through workflow_call, and the build job needs it. Proof: node --test tests/release-workflow.test.mjs
- [ ] #2 The build pushes one image tagged build-<commit SHA> with the label org.opencontainers.image.revision set to that commit, takes the digest from its own push, and imports no cache another ref's run can write. Proof: the same test
- [ ] #3 It attests the digest, then verifies it with gh attestation verify oci://<image>@<digest> --repo <repository> --signer-workflow <repository>/.github/workflows/release.yml --source-ref <the pushed ref> --source-digest <the commit>; a failed verification fails the job; the digest is printed in the run's summary. Proof: the same test; the probe Batch Branch's push run (Task 7)
- [ ] #4 Permissions: contents: read by default; packages: write, id-token: write and attestations: write in the build job only; no Environment, no secret but the run's own token; every action pinned by a 40-character commit SHA. Proof: the same test
- [ ] #5 A push run's concurrency group is build-<ref>, with cancel-in-progress false. Proof: the same test
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Way Signals: 1 yes (it fixes the attestation verification command that Milestone 2 uses verbatim, and the image name and tag the runbook reads). 2 yes (job permissions, package writes). 3 no. 4 yes, for the structure of the file; the live run is shown in Task 7. 5 no. Task Way: Contract First (signals 1, 2).

Task start: commit dd2b29487a44733c32b8d391168da1204bf60ed9 of task-23-release-workflow, 2026-12-07T21:26Z (the first Assignment, Task Contract Writing).
<!-- SECTION:NOTES:END -->
