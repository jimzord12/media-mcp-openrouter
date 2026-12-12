# Review of Repair Milestone 2 (TASK-93), Round 2: the Reviewer's report

The report's verdict, checks and findings, shortened by the Team lead only where it listed each criterion's proof.

**VERDICT: APPROVE.** Reviewed: TASK-93 (TASK-93.1, TASK-93.2, TASK-93.3), `d23c8c6..4ec9e39` on `task-93-mutation-runner`. Round 2.

## Checks the Reviewer ran

- `shared/`: `pnpm run lint` exit 0 (142 files, 112 rules, 5 planted violations reported); `pnpm run typecheck` exit 0; `pnpm test` 31 files, 1133 tests passed; `pnpm run test:integration` 36 files, 450 tests passed.
- Root: `npm test` 2260 tests, 2260 pass.
- The Proof Walk, from the root: exit 0, all 14 criteria PASS, 30 s (Round 1: 72 s); its text matches the committed `output.txt` line for line once timings are masked; nothing left behind.
- The walk's whole-unit run of the real repository (a baseline and one mutation) took 9.8 s: the runner's own tests are left out.
- Vitest 5.1.2's source confirms that `--exclude` adds to a project's own exclude list.
- 10 mutations of the code changed after Round 1, through the runner itself: 10 killed.

## Acceptance criteria and Round 1's findings

All 14 criteria of the three Tasks: proven. Round 1's finding 1 fixed, with a test; finding 2 fixed as decided, with three tests and the saving seen on the real repository; finding 3 taken in part as decided.

## Findings

1. **Optional.** `shared/scripts/mutate.mjs`, the check for a `--tests` file with no test: it compares paths by spelling, so it refuses a real test file named as `tests/./add.test.mjs`, `tests//add.test.mjs` or through a symlink, after the baseline, with a false message. Safe (no wrong kill or survivor), but wrong. Fix: compare real paths on both sides; one more case in the "accepts" test.
2. **Optional.** `shared/scripts/mutate.mjs`, the exclusion glob `tests/unit/mutate-*.spec.ts` is wider than the three files it means: a later unit spec whose name starts with `mutate-` would silently drop out of every whole-unit mutation run. Fix: name the three files.
3. **Nit.** The Proof Walk's records went stale with Round 1's fixes: `able-to-fail.txt` explains FAIL rows by the runner's own tests being in the whole-unit run, and `walk.mjs` says it takes about two minutes.
4. **FYI.** The two behaviours added after Round 1 are proven by their unit tests and mutations, not by the Proof Walk. No action.
5. **FYI.** Root mode checks for files with no test only in the baseline; a mutation that leaves a named file declaring no test is reported SURVIVED, the cautious reading. No action.

## What the Team lead decided

Findings 1, 2 and 3 are taken after the approval, each cheap and clearly right, and fixed in Review Fixes. No Reviewer read those fixes: the Milestone's evidence names them, for the Manager to check in Examine.
