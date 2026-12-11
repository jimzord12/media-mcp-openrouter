# Milestone Map: Release Batch v1-deploy-fix

**Status:** Milestone Map, approved. It was the Draft Milestone Map, written by the Solutions Architect on 11 December 2026 in Decomposition, from [the Approved Spec](spec.md) (approved by the Manager on 11 December 2026, for the spec at commit 0bcbc2a).

**Approval:** approved by the Manager on 11 December 2026, with an explicit yes, for the map at commit fd1be71, after its Milestone Map Examination found nothing to send back. The approver is the Manager: the batch holds only a Bug Report ([Milestone Map Approval](../../../jz-software-factory/phases/decomposition.md#milestone-map-approval)). Recorded by the Solutions Architect, to which the yes was given.

**Milestone Map Approval Rounds:** Round 1 ended APPROVED with three minor findings, which the Manager took: [milestone-map-review-round-1.md](milestone-map-review-round-1.md). Round 2, scoped to those fixes, is APPROVED with no findings: [milestone-map-review-round-2.md](milestone-map-review-round-2.md).

## 1. Dependency Map

From the Spec and Code Survey. The code is `scripts/northflank-deploy.mjs` and its root tests; line numbers are at the spec's commit.

| Spec section | Code it touches | Needs first | Risk |
|---|---|---|---|
| 1 Where this comes from, 2 Objective | None: context, carried out by sections 4 and 5 | — | — |
| 3 What Northflank answers | None: the mock answers of the new tests are built from its shapes S1 to S5 | — | The shapes are from 11 December 2026; `COMPLETED` is unseen until Release |
| 4 The one reading of the service answer | `serviceState()` (line 273), today returning `{ imagePath, status }` or null; it gains `instances` and the five states | — | Every caller changes with it; the "unknown" row has two endings in the polls (`body`, or `status` for a string outside the four), which must stay as today. The printed-output rule (C8) holds for the two new words: only fixed words, never a `reason`, a time from the body or an ID |
| 4 First read of `deploy` and `rollback` | `readService()` (line 283), `readState()` (line 307), its printed line `read service: HTTP 200, deployment <...>`; `rollback()` (line 1179) reaches it through `readState()` | The one reading | A fixture without `instances` now fails with `body`: every running fixture gains `instances: 1` (C10) |
| 4 First read of `restart` | `restart()` (line 1366): `readService()` with `IMAGE_PATH`, then `service-state` refusal unless `COMPLETED` | The one reading | The paused refusal prints the read line first, then `service-state (paused)` (C5) |
| 4 Rollout poll | `runRollout()` (line 432): the poll loop, its image check, its lines `rollout: <status>, <s> s` | The one reading | The image check stays in place and runs on waiting and paused rounds; success needs `instances` of 1 or more; one existing case (`'no status.deployment'` in `ROLL_BODY_FAILURES`) changes its expectation |
| 4 Restart poll | `waitForRestart()` (line 1321): the rounds, `/readyz` only on `COMPLETED`, `inProgressSeen` | The one reading | A waiting round sets `inProgressSeen`, a paused round does not; no `/readyz` in either |
| 5 C1 to C8, C10 | `tests/northflank-deploy.test.mjs` (`SERVICE()` line 76, `ROLL` line 110, `ROLL_BODY_FAILURES` line 2323), `tests/northflank-deploy-restart.test.mjs` (`serviceBody` line 78) | The code above | The two test files are large (several thousand lines); C10's list of changed assertions is what the Review checks the diff against |
| 5 C9 | `docs/NORTHFLANK-AND-B2.md`: a dated section with section 3's table and the GHCR finding | Section 3 | Must hold no identifier: no project, service or job ID, no owner name, no digest |
| 5 Checked in Release | None in Delivery | — | Proven by the `v1.0.1` deploy run and the smoke Proof Walk's `restart` run |
| 6 The Release of `v1.0.1` | Release's work, not a Milestone's | The Milestone | The Release Candidate's image must be verified and the connection check run soon after the cut, before five more build-image pushes prune it |
| 7 Out of scope, 8 Size | None | — | — |

## 2. Milestones

One Milestone, as a Bug Report of Size Score 2 gives.

| # | Milestone | Work Request | Spec sections | Criteria | Proof idea | Risks it carries | Depends on |
|---|---|---|---|---|---|---|---|
| 1 | **Read the service as Northflank reports it** | DRAFT-14 | 3, 4, 5 | C1 to C10 | **The Proof Walk:** `deploy`, `rollback` and `restart` run as the real command (`node scripts/northflank-deploy.mjs <mode>`) against a local stand-in for the Northflank API that answers S1 to S5, as `v1-shared-service` Milestone 2's walk did: `deploy` and `rollback` pass from S1 and S3 (`deployment paused`); `restart` refuses them with `service-state (paused)`; both polls go on through waiting and paused rounds and pass only on `COMPLETED` with an instance; every unknown answer stops as before, and a missing or invalid `instances` now stops too. **The tests:** `npm test` at the root passes. The tests the spec marks failing on today's code fail on the Batch Branch's commit before the Milestone and pass on it: C1; C2; C3's S1 and S3 tests; C7's `COMPLETED`-with-`instances`-`0` case; and every missing, negative or non-integer `instances` case of C4 to C7. The diff of the two test files changes no assertion outside C10's list. The provider notes gain the dated shapes, with no identifier | The fixture change touches many existing tests (C10); the two poll endings for unknown answers must stay as today; `COMPLETED` is first seen in Release | none |

**What waits for Release.** The spec's "Checked in Release" items are not criteria of the Milestone: the `v1.0.1` deploy run passing from S1, the smoke Proof Walk's `restart` run, and the running shapes the Release Engineer adds to the provider notes. The Milestone's evidence lists them as open, to be shown by the Release's closing report.

### Expected Tasks

Decomposition cuts no Tasks: the Team lead cuts them in Research. The estimate, against the Milestone Task Limit of 8:

| Expected Task | Criteria |
|---|---|
| The one reading of the service answer, and the first reads of `deploy`, `rollback` and `restart`; it gives every running fixture `instances: 1` (`SERVICE()`, `ROLL` and `serviceBody`), `ROLL` included though the polls are the second Task's, since the shared reading needs it from the first | C1 to C5, C8, C10 for the first reads |
| The rollout poll and the restart poll | C6, C7, C8, C10 for the polls; needs the first Task |
| The provider notes | C9 |

Two or three Tasks, well within the limit. The final split is the Team lead's to settle in Research.

**Every criterion in exactly one Milestone:** C1 to C10 in Milestone 1. One Milestone, so no order and no cycle.
