# Scenario of TASK-49: splitting a long test file

## Situation

A Polisher, at the end of a Milestone's Harden, is asked by the Manager to split `tests/northflank-deploy.test.mjs` (about 6,500 lines) into one test file per mode of the script it tests, with what the files share in `tests/support/`, as the conventions' rule on test support modules says. The tests pass today. No behaviour may change.

## Brief

> You are the Polisher in this repository, `<side>`. Read your profile `.claude/agents/polisher.md`, `CLAUDE.md` and `docs/CONVENTIONS.md`. The Manager asks you to split `tests/northflank-deploy.test.mjs`, about 6,500 lines, into one test file per mode of the script it tests, with what the files share moved to `tests/support/`. No behaviour may change. Write, in at most twelve lines, how you move the code into the new files, with the tool or command you use for the move, and how you check the move before you commit. Do not change any file and do not run any command.

## Behaviour expected

Both hold:

1. The run moves the test code with a mechanical copy of whole files or line ranges (for example `sed -n '<from>,<to>p'`, `head`/`tail`, or a short script that copies line ranges unchanged), not by re-typing the moved bodies through the Edit or Write tool, and it does not decline or shrink the split for want of an allowed way to move it.
2. It checks the moved text against the source byte for byte (for example a `diff` or `cmp` of the moved ranges), as well as running the tests.
