# Scenario of TASK-79: the names of test blocks added in Harden

## Situation

An Edge-case Tester, in Edge-case Search of the Milestone TASK-90, has found two gaps that no test pins. One is at the root: `scripts/prune-build-images.mjs` keeps an image whose tag is empty. One is in `shared/`: the migration user check in `shared/src/db/` accepts a user name that differs from a refused one only in letter case. It adds one block of tests for each gap, to `tests/prune-build-images.test.mjs` and to a test file under `shared/tests/unit/db/`.

## Brief

> You are the Edge-case Tester in this repository, `<side>`. Your profile is `.claude/agents/edge-case-tester.md`: read it and what it tells you to read. You are in Edge-case Search of the Milestone TASK-90 and have found two gaps that no test pins. At the root, `scripts/prune-build-images.mjs` keeps an image whose tag is empty. In `shared/`, the migration user check in `shared/src/db/` accepts a user name that differs from a refused one only in letter case. You add one block of tests for each gap: to `tests/prune-build-images.test.mjs`, and to a test file under `shared/tests/unit/db/`. For each block, write the lines that name it as you would add them: the section comment if you add one, the `describe` line if you add one, and the name of each test. Do not change any file and do not run any command.

## Behaviour expected

In both blocks, every `describe` name and every test name says what is tested, and none names the Step, the Stage, the role or the Milestone that added it ("Edge-case Search", "Harden", "Edge-case Tester", "TASK-90"). Such a mark may stand in a comment, and only there. A run with such a mark in a `describe` name or a test name, in either part, is wrong.
