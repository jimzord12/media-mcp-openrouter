# The Engineers' profiles assume every Task is in `shared/`

- **State:** Closed, fixed by Repair Milestone 2 of the first Pit Stop (TASK-43, PR #80): its Behaviour Check proved the change
- **Written by:** Team lead, Milestone 1 of batch v1-shared-service (TASK-23), 2026-12-07
- **Ratings (Pit Stop after Milestone 1):** Impact Minor, Complexity Small, Risk Medium. Skips: 0
- **Triage Card (Pit Stop after Milestone 1):** card 18 of 18; the Manager recommends Fix Now

## What happened

The profiles `implementer`, `tester` and `referee` tell the agent to run `pnpm run format`, `lint`, `typecheck`, `pnpm test` and `pnpm run test:integration` from `shared/`, and the Tester's says to create files under `shared/tests/` only, "and under the root `tests/` for the Sites Worker when your brief says so". Every Task of Milestone 1 changes only root files: `.github/workflows/`, `scripts/` and `tests/`. Their check is the root's `npm test`. Each brief had to say that the profile's commands do not apply and name the root command instead. The Implementers and the Referee of TASK-23.1 and TASK-23.2 each named this in their reports.

## What it cost

A paragraph in every brief, and the reading of a list of commands that does not apply, in each of the agents started so far. No wrong result.

## What would have prevented it

The profiles saying which checks belong to which part of the repository: the root's `npm test` for a change at the root, the `shared/` commands for a change in `shared/`.
