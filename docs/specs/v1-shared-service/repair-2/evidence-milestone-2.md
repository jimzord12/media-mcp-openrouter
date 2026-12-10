# Evidence of Repair Milestone 2 (TASK-51): checks on the repository

Repair of the second Pit Stop of batch v1-shared-service. This is a Milestone of code, taken through the Milestone Flow, as Repair says.
- Branch: `task-51-repository-checks`, cut from `1567202`.
- Orders: TASK-37 (its script and CI) and TASK-27 (its check). TASK-37's Machinery sentence, and the guard's Machinery lines, go to Milestone 4 ([plan.md](plan.md)).
- Notes: [notes.md](notes.md).
- Proof Walk: [proof-walk-milestone-repair-2-2/](../proof-walk-milestone-repair-2-2/).

## Each acceptance criterion, with its proof

| Task | Criterion | Proof | Result |
|---|---|---|---|
| 51.1 | #1 exit 0 when every relative link resolves to a file and, for a `.md`, to a GitHub heading anchor (duplicates `-1`, `-2`) | `tests/check-links.test.mjs`; `tests/check-links-edges.test.mjs` (a taken suffix skipped); Proof Walk 51.1 #1 | Green |
| 51.1 | #2 exit 1, each broken link as `<file>:<line>: <target>` with file or anchor missing | `tests/check-links.test.mjs`; Proof Walk 51.1 #2 | Green |
| 51.1 | #3 schemes, fenced code and code spans ignored; percent-decoding | `tests/check-links.test.mjs`, edges (CRLF, backtick runs, escapes); Proof Walk 51.1 #3 | Green |
| 51.1 | #4 the Markdown Git tracks, from the repository root by default | tests on a temporary Git repository; Proof Walk 51.1 #4 | Green |
| 51.1 | #5 exits 0 on this repository | `node scripts/check-links.mjs` at the Milestone's last commit; the test "every relative link in this repository resolves" | Green: all resolve |
| 51.2 | #1 `docs.yml` on pull requests and pushes to main touching Markdown, the check's files and itself; runs the check and its tests on Node 26 | `tests/docs-workflow.test.mjs`; Proof Walk 51.2 #1 | Green |
| 51.2 | #2 house rules: SHA pins, `contents: read`, `persist-credentials: false`, a timeout | `tests/docs-workflow.test.mjs` and the existing workflow tests in `npm test`; Proof Walk 51.2 #2 | Green |
| 51.3 | #1 base main, head `batch/<name>`, a `v<x>.<y>.<z>` tag on the head commit: exit 0 | `tests/guard-main.test.mjs` (lightweight and annotated tags, a bare repository); Proof Walk 51.3 #1 | Green |
| 51.3 | #2 the same with no such tag: exit 1, naming the branch and the missing version tag | `tests/guard-main.test.mjs`, edges (a branch named like a tag; `refs/tags/` filter); Proof Walk 51.3 #2 | Green |
| 51.3 | #3 any other head or base: exit 0 | `tests/guard-main.test.mjs` (the tags are not read); Proof Walk 51.3 #3 | Green |
| 51.3 | #4 inputs from the pull request's environment; one missing: exit 1 | `tests/guard-main.test.mjs`; Proof Walk 51.3 #4 | Green |
| 51.4 | #1 runs on `pull_request_target` into main (decision 65), four types, no paths filter | `tests/guard-main-workflow.test.mjs` W2; Proof Walk 51.4 #1 | Green as far as the file shows. That GitHub reports the check on the head commit, and that the check satisfies a required check, needs a real pull request into `main` (see What a test cannot show) |
| 51.4 | #2 one job named exactly `Batch Branch carries a version tag`; reads the tags; runs the guard | `tests/guard-main-workflow.test.mjs`; Proof Walk 51.4 #2, which plays the job on `pull_request_target`, shows the base branch's copy judging a head branch that edits the guard to always allow, and refuses it | Green |
| 51.4 | #3 house rules | `tests/guard-main-workflow.test.mjs` and the existing workflow tests | Green |

## Full verification

Run at the Milestone's last commit, with Node 26.15.0 and pnpm run as `npx --yes pnpm@12.25.1`:

| Command | Result |
|---|---|
| `node scripts/sync-agents.mjs --check` | Codex agent profiles are up to date |
| `npm test` (root) | 2140 tests, 2140 pass, 0 fail |
| `node scripts/check-links.mjs` | all resolve, exit 0 (the file count grows with each record committed: 398 files and 871 links at the run) |
| `pnpm install --frozen-lockfile` (shared) | exit 0 |
| `pnpm run lint` (shared) | Lint passed: 81 files, 112 rules, 5 planted violations reported; Biome checked 90 files, no fixes |
| `pnpm run typecheck` (shared) | exit 0 |
| `pnpm test` (shared, unit) | 17 files, 705 tests passed |
| `pnpm run build` (shared) | exit 0 |
| `pnpm run test:integration` (shared), PostgreSQL 18 from `docker run postgres:18`, `dockerd` started by hand | 11 files, 118 tests passed |
| Proof Walk, `node docs/specs/v1-shared-service/proof-walk-milestone-repair-2-2/walk.mjs` | exit 0, all 14 sections green; output committed |

## The edge cases

- **The Edge-case Tester mutated both scripts and the workflows in a scratch copy.** It wrote a one-off runner, because `shared/scripts/mutate.mjs` reaches only `shared/`.
  - `scripts/guard-main.mjs`: 52 mutants at full depth. 43 were caught by the Task's tests. 4 survived and are now caught by new tests: the `refs/tags/` filter, a three-field line, an empty SHA, and `GIT_TERMINAL_PROMPT`. 5 are equivalent or unreachable.
  - `scripts/check-links.mjs`: 44 mutants, kept shallow. 32 were caught by the Task's tests. 5 survived and are now caught by new tests: a longer backtick run, escape parity, a link with no closing `)`, combining marks, and CRLF. 4 were left out.
  - The two workflows: 16 mutants, all caught.
- **New tests:** `tests/guard-main-edges.test.mjs` and `tests/check-links-edges.test.mjs`, 10 tests. Review Fixes added one more, for a suffix already taken.
- **No bug was found.**
- **Each criterion in scope at full depth holds:**
  - An untagged `batch/` head into `main` never passes.
  - A failure to read the tags, an unexpected throw, a missing input or a malformed SHA each gives exit 1.
- **Left out on purpose, at the balanced Rigor Level:**
  - In the link check: `<` inside an angle-bracket target, a directory named `*.md` linked with an anchor (Review Round 2's Optional finding), a target with two `#`, and an escaped `)` in a target.
  - An empty Git repository: the check passes with 0 files.
  - `readRemoteTags` has no timeout of its own. The job's 5-minute timeout makes a hang a failure, not a pass.
- **The Reviewers' own mutations:** Round 1 ran 28, all caught. Round 2 ran 12; 11 were caught, and the survivor is the `*.md` directory edge above.

## The Review

The briefs, word for word, are in [review-m2/](review-m2/), with local paths replaced by placeholders. Each Round's report and dispositions are in the same folder.

| Round | Verdict | Findings | Must be fixed |
|---|---|---|---|
| 1 | CHANGES NEEDED | 1 Required, 1 Optional, 1 Nit, 2 FYI | 1. It and the Optional and the Nit were fixed: Windows-safe fake-git tests, the plan's row for Milestone 4, and GitHub's duplicate-slug rule |
| 2 | APPROVE | 1 Optional, 2 FYI | 0. The Optional was not taken (above) |

## Each Task's Task Way

| Task | Task Way | Referee Rounds |
|---|---|---|
| 51.1 link check | Contract First | 1 |
| 51.2 docs workflow | Test First | 1 |
| 51.3 guard script | Contract First | 1 |
| 51.4 guard workflow | Contract First | 2: the second after the Contract Side change of decision 65 |

## What a test cannot show

- **The real runs on GitHub.** That `pull_request_target` runs the base branch's copy, that its check is reported on the head commit, and that a ruleset can require it all need a real pull request into `main`.
  - Under `pull_request_target`, the guard first runs once the workflow is on `main`, after this batch's Release.
  - The Milestone Notes have the owner create the ruleset only once such a pull request shows the check.
  - The Proof Walk plays the job locally, as Actions would.
- **Windows.** Root `npm test` on the owner's Windows machine. The fake-git tests skip on win32 and the CLI tests pass `SystemRoot` (Review Round 1's R1), but none of this was run on Windows.
- **The docs workflow's real run.** It runs on the first pull request with a Markdown change.

## Decisions the Team lead took

- **The cut:** four Tasks, a script and a workflow for each order. The Manager approved it (decision 64).
- **The guard reads tags with `git ls-remote --tags origin`,** matched to the head commit, peeled tags included. It works at any checkout depth and under either trigger, so the switch of decision 65 needed no script change.
- **A failure to read the tags is exit 1, not a separate code.** A required check reads any non-zero alike, and the message says the check did not run.
- **`GITHUB_BASE_REF` and `GITHUB_HEAD_REF` stay the guard's inputs under `pull_request_target`,** where Actions sets them from the pull request. The Manager agreed.
- **Clauses made exact after Blind Test Writing,** in the readings the tests took: four in 51.1's contract, three in 51.3's.
- **Review Round 2's Optional finding was not taken,** for the reason above.

## Still open

- **The owner's ruleset.** It is a separate ruleset on the default branch that requires `Batch Branch carries a version tag` and lists no bypass actor. It is created after the batch's Release, once a pull request into `main` shows the check on its head commit. The Manager takes it to the owner.
- **TASK-37's Machinery sentence and the guard's Machinery lines.** These are: the Team lead runs the link check before a Form Check, and the brief carries its result; the conventions name both workflows; Release re-runs the guard after Version Tagging. They are in Milestone 4. TASK-37 and TASK-27 are marked done there, not here.
- **The version tag pattern lives in two places,** pinned equal by a test. Exporting it from `scripts/release-validate.mjs` would leave one copy.

## Cost lines

The tool does not report money, and every agent ran on model opus. The tool doesn't report brief sizes; each brief is about one screen.

| Agent | Work | Tokens | Tool calls | Duration |
|---|---|---|---|---|
| Implementer (effort medium) | 51.1 contract; 51.1 code (after one start stopped by the 5-hour limit before any work, not reported) | 32,506; 35,611 | 8; 12 | 89 s; 140 s |
| Tester (effort medium) | 51.1 tests | 57,628 | 15 | 244 s |
| Referee (effort medium) | 51.1 Round 1 | 22,928 | 5 | 39 s |
| Tester | 51.2 tests | 36,842 | 12 | 96 s |
| Implementer | 51.2 code | 18,947 | 4 | 32 s |
| Referee | 51.2 Round 1 | 17,890 | 4 | 37 s |
| web-fetch | GitHub's docs on `pull_request_target` (host not reachable) | 7,844 | 3 | 7 s |
| Implementer | 51.3 contract; 51.3 code | 42,902; 29,600 | 6; 7 | 96 s; 74 s |
| Tester | 51.3 tests | 61,204 | 17 | 240 s |
| Referee | 51.3 Round 1 | 21,776 | 5 | 42 s |
| Implementer | 51.4 contract; 51.4 code; 51.4 rework (decision 65) | 39,323; 20,395; 21,482 | 13; 5; 7 | 79 s; 34 s; 47 s |
| Tester | 51.4 tests; 51.4 rework | 35,193; 38,819 | 8; 16 | 103 s; 80 s |
| Referee | 51.4 Rounds 1 and 2 | 20,905; 21,713 | 5; 5 | 28 s; 46 s |
| Edge-case Tester (effort high) | Edge-case Search and Proof Walk; the Proof Walk redone for decision 65 | 145,799; 178,286 (cumulative on resume) | 40; 11 | 899 s; 187 s |
| Polisher (effort high) | Milestone Tidying | 107,783 | 34 | 169 s |
| Reviewer (effort high) | Rounds 1 and 2 | 150,399; 82,069 | 42; 22 | 402 s; 226 s |
| Implementer | Review Fixes, Round 1 | 41,546 | 23 | 86 s |

## Friction Reports

- [2026-12-03-mutation-runner-follow-ups.md](../../../machinery-friction-inbox/2026-12-03-mutation-runner-follow-ups.md): a "Seen again" line. The runner reaches only `shared/`, and this Milestone's code is root scripts.
- Also met, but not a gap in the Machinery: the Proof Walk records live counts and SHAs, so any commit changes its output. The Polisher named it, and the evidence's verification row explains it.
