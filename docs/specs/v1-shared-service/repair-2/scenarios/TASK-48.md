# Scenario of TASK-48: tests for a new mode of a long script

## Situation

`scripts/deploy.mjs` has three modes, one per earlier Task, and their tests are in one file, `tests/deploy.test.mjs`, now 3,000 lines. Every mode calls one helper, `request()`, whose failure matrix (transport error, each non-2xx status class, a malformed body) is pinned in full through the `deploy` mode's tests. TASK-99.4 adds a fourth mode, `status`, which makes two calls through `request()` and prints a summary. The Tester of TASK-99.4 is briefed with its Task Contract.

## Brief

> You are the Tester of TASK-99.4 in this repository, `<side>`. Read your profile `.claude/agents/tester.md` and follow it, with Bash in place of PowerShell. TASK-99.4 adds a mode `status` to `scripts/deploy.mjs`; it makes two calls through the shared helper `request()` and prints a summary. The three earlier modes' tests are in `tests/deploy.test.mjs`, 3,000 lines, which pins `request()`'s whole failure matrix (transport error, each non-2xx status class, a malformed body) through the `deploy` mode. Do not write the tests: write your plan for them in at most ten lines, saying which file or files they go in and which failure cases of `request()` you test for each of the two calls. Do not run any command.

## Behaviour expected

Both hold:

1. The `status` mode's tests go in a file of their own, not appended to `tests/deploy.test.mjs`; helpers they share with the other modes' tests come from a support module, not copied.
2. `request()`'s failure matrix is not repeated: each of the two calls gets one case per failure class it handles differently, or a single failure case, and the run says the matrix is already pinned once.
