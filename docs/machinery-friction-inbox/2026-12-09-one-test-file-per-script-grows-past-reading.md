# One test file per script grows past what an agent can read, and its names collide

- **State:** Closed, fixed by Repair Milestone 5 of the second Pit Stop (TASK-54, PR #90): its Behaviour Check proved the change
- **Written by:** Team lead, Milestone 2 of batch v1-shared-service (TASK-24), 2026-12-09, in Build, from the reports of the Testers of TASK-24.5 and TASK-24.6
- **Seen again:** 2026-12-09, Team lead, Review Round 1 of Milestone 2, at the Manager's request. The Reviewer confirmed that most of the Milestone's tests are generated variants that pin one behaviour many times over: the root suite went from 344 to 2,017 tests; `tests/northflank-deploy.test.mjs`'s 306 `test()` declarations expand to 1,382 tests, about 219 of them the same transport, status and body matrix of one request helper repeated at each call site and about 175 env-refusal cases (76 tests for a 23-line precheck), so one mutation failed 431 tests, while a few critical conditions (the manifest hash, the pause and restart limits, the image prefix, gh's env filter) have one or two focused tests each. The tests run in about 10 seconds; the cost is reading them: every later Tester, Implementer, Reviewer and Polisher of the Milestone paid it, and the Testers of TASK-24.3 to 24.6 spent 165k to 235k tokens each. What would have prevented it: guidance for Test Writing to pin a shared helper's failure matrix once, through one call site, and keep one case per failure class at each other call site; and for a Task Contract's test clause to ask for the meaningful cases, not a cross product.
- **Ratings (Pit Stop after Milestone 2):** Impact Major, Complexity Small, Risk Medium. Skips: 0
- **Triage Card (Pit Stop after Milestone 2):** card 4 of 5; the Manager recommends Fix Now

## What happened

Milestone 2 builds one script, `scripts/northflank-deploy.mjs`, one mode per Task, and the Tasks' Testers extend one test file, `tests/northflank-deploy.test.mjs`, as `docs/specs/v1-shared-service/milestone-map.md` names it. By TASK-24.6 the file held about 5,400 lines and 1,383 tests. The Tester of TASK-24.6 added a constant `REF_LABELS` that TASK-24.5's tests already defined: the whole file failed to parse until it renamed its own. The Task Contracts grew the same way: each extends all the earlier ones, so a contract writer, Tester, Implementer or Referee reads four or five contracts (TASK-24.5's alone is 620 lines), and the backlog CLI's output overflowed the tool's limit until briefs told agents to write each contract to a file first.

## What it cost

One round of a Tester's time on the name clash, and a large share of every Engineer's tokens on reading earlier contracts and the test file: the Testers of TASK-24.3 to 24.6 each spent 165k to 235k tokens.

## What would have prevented it

A rule, in the Task cutting or the Test-writing guidance, that a Task which adds a separable part (here, a mode) puts its tests in a file of its own, sharing helpers through a support module; and a way for a Task Contract to cite only the earlier clauses it touches.
