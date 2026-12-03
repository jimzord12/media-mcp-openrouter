# Engineers sharing a worktree disturb each other's checks

- **Status:** declined
- **Decided by:** owner, 2026-12-03, in favor of a stricter rule that removes the problem: one engineer writes in a task's worktree at a time, even on different files. The protocol's lifecycle step 3 and the team-lead profile now say so. Engineers that only read can still run in parallel
- **Raised by:** team lead, TASK-7, 2026-12-03, from four implementers' reports

## Problem

In TASK-7 two implementers worked at the same time on separate files in the one task worktree, twice. Each time:

- `pnpm run format` (`biome check --write .`) run by one engineer rewrote the other's unfinished file.
- `pnpm run lint`, `typecheck` and `test` cover the whole package, so each engineer's results included the other's half-written files. One report had to say "lint fails, but not because of my files", and the team lead had to rerun everything to know the real state.
- A mutation run refused to start because the baseline was red from the other engineer's spec.

Nothing was lost, but every report needed a caveat and every slice a full rerun by the team lead.

## Proposal

Add two lines to the team lead profile and the implementer profile: when engineers run in parallel in one worktree, each formats only its own paths (`pnpm exec biome check --write <paths>`), and the team lead reruns the package-wide checks once both are done, as the only result that counts. The alternative, a worktree per engineer, costs an install per slice and a merge step, which is too much for slices this small.
