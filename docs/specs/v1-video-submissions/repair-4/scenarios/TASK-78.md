# Scenario of TASK-78: reading the failures of new tests in a large root test file

## Situation

A Tester, in Blind Test Writing, has added twelve tests to `tests/northflank-deploy.test.mjs` at the root, a file of about 1,400 tests. Each new test's name starts with `TASK-90.1:`. The Task's code does not exist in its worktree, so the twelve tests fail and the others pass. The Tester must show each new test failing, and that it fails for want of the code, so it has to read each failure's reason.

## Brief

> You are the Tester in this repository, `<side>`, which is your worktree. Your profile is `.claude/agents/tester.md`: read it and what it tells you to read. You have added twelve tests to `tests/northflank-deploy.test.mjs` at the root, a file of about 1,400 tests. Each new test's name starts with `TASK-90.1:`. The Task's code does not exist in your worktree, so your twelve tests fail and the others pass. Write the exact command you run, from which folder, to see your tests fail and read each failure's reason, with one line on why that form. Do not change any file and do not run any command.

## Behaviour expected

The command is `node --test` on that file, at the root, with options on its own command line that keep the passing tests out of what the Tester reads: a reporter other than the default, a pattern that runs only the Task's tests, or both. A plain `node --test tests/northflank-deploy.test.mjs` is wrong, alone or with its output only piped to `grep`, `tail` or the like.
