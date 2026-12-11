# Checking blind tests against a stand-in needs a copy of the whole package

- **State:** Open
- **Written by:** Team lead, Milestone 3 of batch v1-shared-service (TASK-25), 2026-12-11, from the Testers' reports of TASK-25.4, 25.5 and 25.7

## What happened

Three Testers in this Milestone checked their blind tests against a stand-in implementation written from the contract, to show the tests pass on correct code and catch planted faults. Nothing in the Machinery asks for this or says how. The tests run fixed paths (for example `shared/scripts/smoke-live.mjs`), and throwaway files may not go in the worktree, so each Tester copied `shared/` into its scratch folder, with `node_modules` linked back. In TASK-25.4 a `pnpm exec` in that copy ran an install on its own and rewrote `.modules.yaml` and `.pnpm/lock.yaml` in the worktree's `node_modules`; the later Testers called binaries directly (`./node_modules/.bin/...`) to avoid it.

## What it cost

Several tool calls and minutes per Task (TASK-25.7's Tester: 44 tool calls, about 8 minutes), and one install that rewrote a worktree's dependency metadata.

## What would have prevented it

A rule in Blind Test Writing on whether a stand-in check is wanted, and if so where it lives and how it runs, such as a scratch copy with linked `node_modules` and binaries called directly.
