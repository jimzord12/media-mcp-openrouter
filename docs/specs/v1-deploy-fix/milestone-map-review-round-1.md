# Milestone Map Review, Round 1: Release Batch v1-deploy-fix

A fresh Reviewer, started by the Manager on 11 December 2026, reviewed `milestone-map.md` at `5766bd3` against the approved spec. Read-only; no code checks.

**Verdict: APPROVED, with three minor findings.** Every criterion C1 to C10 lands in Milestone 1 and only there; every place that reads the service is mapped; the Dependency Map's line numbers are right; C10's fixture list is complete; one Milestone of 2 to 3 Tasks fits Size Score 2 and the Milestone Task Limit of 8; the Release-checked items are left open; nothing outside the spec crept in.

- **MR1-1, minor. Section 1, Dependency Map:** spec sections 1 and 2 have no row, and the printed-output rule (C8) has none. Suggested: one row for sections 1 and 2 ("context; carried out by sections 4 and 5"), and the printed-output rule in the risk of the "one reading" row.
- **MR1-2, minor. Section 2, Proof idea:** it describes the unit tests, not the Proof Walk. Suggested: the Proof Walk runs `deploy`, `rollback` and `restart` as the real command against a local stand-in for the Northflank API answering S1 to S5, as Milestone 2 of `v1-shared-service` did; "as before" gains "and a missing or invalid `instances` now stops too"; name every test the spec marks as failing on today's code (C1, C3, the `instances` cases of C4 to C7, C7's paused-round case).
- **MR1-3, minor. Section 2, Expected Tasks:** both polls also call `serviceState()`, so if Task 1 makes `instances` required, the poll tests on `ROLL` go red until Task 2. Suggested: Task 1 gives every fixture, `ROLL` included, its `instances: 1`, or the map says the split is the Team lead's to settle.

## Milestone Map Examination (Manager)

The three minor findings are taken: the Solutions Architect corrects the map, and a fresh Reviewer runs Round 2, scoped to the three corrections.
