# Review of Repair Milestone 2 (TASK-93), Round 1: the Reviewer's report

The report's verdict, checks and findings, shortened by the Team lead only where it listed each criterion's proof; local paths are replaced by placeholders.

**VERDICT: CHANGES NEEDED.** Reviewed: TASK-93 (TASK-93.1, TASK-93.2, TASK-93.3), `d23c8c6..7176ea2` on `task-93-mutation-runner`. Round 1.

## Checks the Reviewer ran

- `shared/`: `pnpm run lint` exit 0 (142 files, 112 rules, 5 planted violations reported); `pnpm run typecheck` exit 0; `pnpm test` 31 files, 1127 tests passed, 21.3 s; `pnpm run test:integration` 36 files, 450 tests passed.
- Root: `npm test` 2260 tests passed, 0 failed.
- The unit project without `tests/unit/mutate-*.spec.ts`: 1072 tests, 4.5 s. Those three specs alone: 55 tests, 20.4 s.
- The Proof Walk, from the root: exit 0, all 14 criteria PASS, 72 s; its text matches the committed `output.txt` line for line apart from timings.
- 27 mutations of `scripts/mutate.mjs` through the runner itself against the three specs: 25 killed, 2 survived (the two FYIs below), about 13 minutes.
- The test counts in the Task notes (21, 39, 42) and the 13 Harden tests add up to the 55 runner tests.

## Acceptance criteria

All 14 criteria of the three Tasks: proven, each by named tests and the Proof Walk. TASK-93.2 #2 proven for the criterion's words, with the first Required finding against it.

## Findings

1. **Required.** `shared/scripts/mutate.mjs`, `narrowToRootTests`: in root mode `--tests` accepts any regular file in the copy, not only a test file. `--root --tests src/add.js` runs the source file with `node --test`, which sees no test and exits 0, so the baseline passes and every mutation is reported `SURVIVED ... (root)`, exit 1. Shared mode refuses the same slip. Fix: after the root baseline, refuse the run (exit 2, before any mutation) when a named file has no test in the report, with the existing `No test file of the root project matches --tests <path>.` line; a test for it; the header.
2. **Required.** The runner's own tests, in the unit project, take about 80% of that project's time: every shared-mode mutation run of the whole unit project pays about 21 s per mutation in place of about 4.5 s, for tests that can never kill a mutation of `shared/src`. That works against TASK-89, whose report is about mutation-run time. A stop of such a run also lands in those tests and leaves `mutate-fixture-*` folders in the temp directory. Fix, one of: (a) a project of their own; (b) the runner leaves them out by default unless a mutation's file is `scripts/mutate.mjs`; (c) at least say it in the header.
3. **Optional.** `shared/tests/support/mutate-fixture.ts`: fixtures live in the temp directory with a link to the real `shared/node_modules`; a test killed mid-run leaves one. Fix: make them under a git-ignored `.review-*` folder inside `shared/`, or at least name the leftover and its link-first removal in the header.
4. **FYI.** The mutation dropping `run.status === 1 &&` from the root kill condition survived; no way found to stage a failed test with another exit code. No action.
5. **FYI.** The mutation removing the early `if (stopSignal) return Promise.reject(stopped);` survived the unit tests; the contract declares a stop during the copy unpinned there, and the Proof Walk's root stop during the copy covers it.
6. **FYI.** A nested runner orphaned by a stopped unit run does not linger: it removed its own copy.

## What the Team lead decided

- Finding 1: fixed as proposed.
- Finding 2: (b). The tests stay in the unit project, as Task Examination approved; in shared mode the runner leaves `tests/unit/mutate-*.spec.ts` out of the unit project's runs unless the list holds a mutation of `scripts/mutate.mjs` or `--tests` is given. (a) would put the runner's tests out of the runner's own reach, whose projects are `unit` and `integration`.
- Finding 3: taken in part. The fixtures stay in the temp directory: inside the checkout a killed `pnpm test` would leave links there. The header names the leftover and its removal. With finding 2 fixed, a stopped run meets those tests only when it mutates the runner.
