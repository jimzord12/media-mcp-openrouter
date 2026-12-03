# The mutation runner needs three small additions

- **Status:** accepted
- **Raised by:** team lead, TASK-7, 2026-12-03, from the tester's, the polisher's and two reviewers' reports
- **Decided by:** owner, 2026-12-03, for the profiles: the reviewer and tester profiles now use the runner in place of the copy recipe. Manager, 2026-12-03, for the script: all four items of the proposal (the skip option, the names of the killing tests, a line as each mutation finishes, and the header sentence on how to write the list) are the first slice of TASK-8, recorded in that task's notes

## Problem

`shared/scripts/mutate.mjs` was used for about 240 mutations in TASK-7 by the tester, the polisher, three reviewers and the team lead, and it replaced the hand-built runners of TASK-6. Its users met the same few gaps:

- It stops when the baseline fails, so a tester who has just left a failing test for a defect cannot rerun survivors without marking that test `skip` by hand.
- It reports which project killed a mutation, not which test. Showing that one rewritten test still catches a mutation meant choosing mutations only that test can catch.
- It prints everything at the end, so a long background run shows no progress.
- A mutation list written from a PowerShell double-quoted string had `${id}` expanded, which made one entry invalid.
- The task reviewer's guide still describes its own copy recipe (`Copy-Item` and `vitest --root`) next to the runner.

Separately, the first version was briefed to run `pnpm exec vitest` in the scratch copy. pnpm 12 checks dependencies before a run, saw a new project path with a linked `node_modules`, and began reinstalling into the real `node_modules`. The script now runs Vitest through Node. Nobody should run `pnpm` inside a `.review-mutate-*` copy.

## Proposal

In one small task: a `--skip-test <pattern>` option passed to Vitest as `-t` with the match inverted, the names of the failing tests in each "killed" line, one line printed as each mutation finishes, and a sentence in the header that the list is best written as a `.json` file or a single-quoted here-string. Point the reviewer and tester profiles at the runner in place of the copy recipe: that last part changes agent instruction files, so it is the owner's decision.
