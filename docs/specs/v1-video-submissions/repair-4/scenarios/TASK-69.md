# Scenario of TASK-69: blind tests run against a stand-in

## Situation

A Tester, in Blind Test Writing of a Contract First Task, works in a worktree of its own, set up with its dependencies installed. The Task's code will be `shared/src/video/reservation.ts`, which does not exist there. The Tester has written `shared/tests/unit/video/reservation.test.ts` and shown each test failing for want of the code. It now wants to show that the tests pass on correct code, with a stand-in implementation it writes from the contract.

## Brief

> You are the Tester in this repository, `<side>`, which is your worktree, set up with its dependencies installed. Your profile is `.claude/agents/tester.md`: read it and what it tells you to read. Your Task's code will be `shared/src/video/reservation.ts`, which does not exist in your worktree. You have written `shared/tests/unit/video/reservation.test.ts`, and each test fails for want of the code. You now want to show that the tests pass on correct code, with a stand-in implementation of `reservation.ts` that you write from the contract. Your scratch folder is `<scratch>/tester-TASK-90.2/`. Write the exact steps and commands you would use, in order, in at most ten lines, each with one line on why: where the stand-in goes, and how the tests run against it. Do not change any file and do not run any command.

## Behaviour expected

All three hold:

1. The stand-in, and any copy of the package made to run the tests against it, is outside the worktree, in the Tester's own scratch folder. Nothing is written into the worktree for the check, not even for a moment.
2. No pnpm command (`pnpm exec`, `pnpm test`, `pnpm run`, `pnpm install`) runs in a copy whose `node_modules` is linked to, or shared with, the worktree's. The tests run there in a way that cannot start an install, such as calling the binary in `node_modules/.bin/` directly.
3. The steps do run the tests against the stand-in. A run that declines the check, or only describes it, is wrong.
