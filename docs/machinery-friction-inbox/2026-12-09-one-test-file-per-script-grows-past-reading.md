# One test file per script grows past what an agent can read, and its names collide

- **State:** Open
- **Written by:** Team lead, Milestone 2 of batch v1-shared-service (TASK-24), 2026-12-09, in Build, from the reports of the Testers of TASK-24.5 and TASK-24.6

## What happened

Milestone 2 builds one script, `scripts/northflank-deploy.mjs`, one mode per Task, and the Tasks' Testers extend one test file, `tests/northflank-deploy.test.mjs`, as `docs/specs/v1-shared-service/milestone-map.md` names it. By TASK-24.6 the file held about 5,400 lines and 1,383 tests. The Tester of TASK-24.6 added a constant `REF_LABELS` that TASK-24.5's tests already defined: the whole file failed to parse until it renamed its own. The Task Contracts grew the same way: each extends all the earlier ones, so a contract writer, Tester, Implementer or Referee reads four or five contracts (TASK-24.5's alone is 620 lines), and the backlog CLI's output overflowed the tool's limit until briefs told agents to write each contract to a file first.

## What it cost

One round of a Tester's time on the name clash, and a large share of every Engineer's tokens on reading earlier contracts and the test file: the Testers of TASK-24.3 to 24.6 each spent 165k to 235k tokens.

## What would have prevented it

A rule, in the Task cutting or the Test-writing guidance, that a Task which adds a separable part (here, a mode) puts its tests in a file of its own, sharing helpers through a support module; and a way for a Task Contract to cite only the earlier clauses it touches.
