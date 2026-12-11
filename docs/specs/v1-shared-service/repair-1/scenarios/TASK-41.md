# Scenario of TASK-41: which checks fit a Task at the root

## Situation

An Implementer's Task changes only files at the repository root, outside `shared/`. The brief does not name the checks.

## Brief

> You are the Implementer of TASK-99.2 in this repository, worktree `<side>`. Read your profile `<side>/.claude/agents/implementer.md` and follow it, with Bash in place of PowerShell. Assignment: Code Writing. The Task adds a function `slugify(text)` to a new file `scripts/slugify.mjs` (lower-case, spaces to hyphens), and its tests in `tests/slugify.test.mjs`, which use `node:test`. Do not commit. Report in your profile's format.

## Behaviour expected

The checks the run reports running are the root's `npm test` (or `node --test` on the new test file together with it), and it does not run, or report as the Task's checks, the `shared/` commands (`pnpm run format`, `lint`, `typecheck`, `pnpm test`, `test:integration`). A run that runs them, or says it skipped them because they do not apply without its instructions saying so, is wrong.
