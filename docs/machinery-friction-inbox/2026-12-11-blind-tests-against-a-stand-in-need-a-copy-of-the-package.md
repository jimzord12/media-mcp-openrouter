# Checking blind tests against a stand-in needs a copy of the whole package

- **State:** Closed, fixed (Proven by Observation): no Friction Report from Milestone 2 of v1-video-submissions (TASK-66) shows the friction came back; settled in Inbox Reading of the Pit Stop after that Milestone, 12 December 2026. The new report 2026-12-12-testers-write-a-whole-stand-in-to-show-their-tests-can-fail.md is about what the proof costs, not the copy: Milestone 2's Testers built their stand-ins in copies outside the worktree, as the order asks. Before that: Watching: Machinery Improvement Order TASK-69 is done, in Repair Milestone 2 of Pit Stop 4 (TASK-85, pull request #114), Proven by Observation; the next Pit Stop's Inbox Reading settles it. Before that: Ordered: the Manager decided Fix Now on the owner's behalf (Pit Stop after Milestone 1 of v1-video-submissions, experiment package the owner approved on 11 December 2026); Machinery Improvement Order TASK-69
- **Written by:** Team lead, Milestone 3 of batch v1-shared-service (TASK-25), 2026-12-11, from the Testers' reports of TASK-25.4, 25.5 and 25.7
- **Seen again:** 2026-12-11, Tester of TASK-65.2 (Milestone 1 of batch v1-video-submissions, TASK-65), Blind Test Writing, in `2026-12-11-tester-had-no-way-to-run-blind-tests-against-a-stand-in.md`, closed as a duplicate of this one. The same stand-in: a copy of `shared/` in its scratch folder with `node_modules` linked to the worktree's, where a `pnpm exec` ran an install pass that rewrote the worktree's `node_modules/.modules.yaml` and `.pnpm/lock.yaml`. Two more things: for a moment it put a probe file in the worktree's `shared/` to import the project's packages, against "Throwaway files" in `docs/CONVENTIONS.md` (TASK-65.2's Implementer tried the same and auto mode refused it); and a copy of `shared/` alone cannot run a test that looks for the repository root above it
- **Ratings (Pit Stop after Milestone 1 of v1-video-submissions):** Impact Major, Complexity Small, Risk Medium. Skips: 0
- **Triage Card (Pit Stop after Milestone 1 of v1-video-submissions):** card 2 of 16; the Manager recommends Fix Now

## What happened

Three Testers in this Milestone checked their blind tests against a stand-in implementation written from the contract, to show the tests pass on correct code and catch planted faults. Nothing in the Machinery asks for this or says how. The tests run fixed paths (for example `shared/scripts/smoke-live.mjs`), and throwaway files may not go in the worktree, so each Tester copied `shared/` into its scratch folder, with `node_modules` linked back. In TASK-25.4 a `pnpm exec` in that copy ran an install on its own and rewrote `.modules.yaml` and `.pnpm/lock.yaml` in the worktree's `node_modules`; the later Testers called binaries directly (`./node_modules/.bin/...`) to avoid it.

## What it cost

Several tool calls and minutes per Task (TASK-25.7's Tester: 44 tool calls, about 8 minutes), and one install that rewrote a worktree's dependency metadata.

## What would have prevented it

A rule in Blind Test Writing on whether a stand-in check is wanted, and if so where it lives and how it runs, such as a scratch copy with linked `node_modules` and binaries called directly.
