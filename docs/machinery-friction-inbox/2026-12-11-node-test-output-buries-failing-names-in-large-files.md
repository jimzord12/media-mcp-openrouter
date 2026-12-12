# The default `node --test` output buries the failing tests' names in the large deploy test files

- **State:** Closed, fixed (Proven by Observation): no Friction Report from Milestone 2 of v1-video-submissions (TASK-66) shows the friction came back; settled in Inbox Reading of the Pit Stop after that Milestone, 12 December 2026. Before that: Watching: Machinery Improvement Order TASK-78 is done, in Repair Milestone 2 of Pit Stop 4 (TASK-85, pull request #114), Proven by Observation; the next Pit Stop's Inbox Reading settles it. Before that: Ordered: the Manager decided Fix Now on the owner's behalf (Pit Stop after Milestone 1 of v1-video-submissions, experiment package the owner approved on 11 December 2026); Machinery Improvement Order TASK-78
- **Written by:** Team lead, from the Tester's report, Milestone 1 of batch v1-deploy-fix (TASK-64.1), 2026-12-11
- **Seen again:** 2026-12-11, Tester of TASK-65.1 (Milestone 1 of batch v1-video-submissions, TASK-65), Blind Test Writing: in `tests/prune-build-images.test.mjs` (about 1,400 lines) it had to run again with `--test-reporter=tap` and grep to read why its tests failed, although its brief gave a grep for the failing names.
- **Ratings (Pit Stop after Milestone 1 of v1-video-submissions):** Impact Minor, Complexity Small, Risk Low. Skips: 0
- **Triage Card (Pit Stop after Milestone 1 of v1-video-submissions):** card 11 of 16; the Manager recommends Fix Now

## What happened

The Tester ran `node --test tests/northflank-deploy.test.mjs` (about 1,400 tests) to see its new tests fail for want of the code. With the default spec reporter, the names and reasons of the 15 failing tests were lost among the passing lines. It ran each file again with `--test-reporter=tap` and `--test-name-pattern` to read why each test failed.

## What it cost

One extra run of each file, and the time to find the flags, in an Assignment whose whole point is reading each failure.

## What would have prevented it

The checks in `docs/CONVENTIONS.md` ("One test file", in "Commands that are easy to get wrong") giving, for a large root test file, the form that shows only the failures with their reasons, such as `node --test --test-reporter=tap --test-name-pattern=<the Task's prefix> <file>`, so that each brief can pass it on.
