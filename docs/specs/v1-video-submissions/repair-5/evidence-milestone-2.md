# Evidence of Repair Milestone 2 (TASK-93): the mutation runner's gaps

Repair of Pit Stop 5 of batch v1-video-submissions. Branch `task-93-mutation-runner`, cut from `d23c8c6` on the Batch Branch. A code Milestone: it carries out the orders TASK-71 and TASK-89 by changing `shared/scripts/mutate.mjs`, in three Tasks, each Contract First, through the full Milestone Flow. The code's last change is `f01d1a6`; later commits hold records only.

## What changed

The mutation runner, `shared/scripts/mutate.mjs`:

| Change | Task | What a caller sees |
|---|---|---|
| One project only | 93.1 | `--integration-only` beside `--unit-only`; the two together are refused |
| Named test files | 93.1 | `--tests <path>`, repeatable; a project with no named file is not run; a path that is no test file refuses the run with exit code 2 before any mutation |
| Root code | 93.2 | `--root --tests <root test file>` mutates files outside `shared/` in a copy of the repository and runs the named files with `node --test`; it does not build the Worker |
| A stopped run | 93.3 | On SIGINT or SIGTERM it stops its test run, prints `Stopped by <signal> after <k> of <n> mutations.`, removes its copy, and exits 130 or 143 |
| After Review Round 1 | | Root mode refuses a `--tests` file that declares no test; the unit project's runs leave out the runner's own three spec files unless the run mutates the runner or names them |

The header of the file states each of these. The runner had no tests before; it has 65 now, in `shared/tests/unit/mutate-narrowing.spec.ts`, `mutate-root.spec.ts` and `mutate-stop.spec.ts`, on a fixture repository built by `shared/tests/support/mutate-fixture.ts`.

## Each order and criterion, with its proof

| Order | Task | Criterion | Proof | Result |
|---|---|---|---|---|
| TASK-89 | 93.1 | #1 one project only; the two options together refused | `mutate-narrowing.spec.ts`, "projects run" and the refusal rows; Proof Walk 93.1 #1 | Done |
| TASK-89 | 93.1 | #2 `--tests` narrows baseline and mutations | `mutate-narrowing.spec.ts`, "--tests"; Proof Walk 93.1 #2 | Done |
| TASK-89 | 93.1 | #3 a path that matches no test is refused before any mutation | `mutate-narrowing.spec.ts`, "refusal of a --tests path"; Proof Walk 93.1 #3 | Done |
| TASK-89 | 93.1 | #4 without the new options, lines and exit codes as before | `mutate-narrowing.spec.ts`, "results and exit codes with no options"; Proof Walk 93.1 #4 | Done |
| TASK-89, TASK-71 | 93.1 | #5 the header gives the options and says a unit kill says nothing about the integration tests | The header's lines; the usage-line test; Proof Walk 93.1 #5 | Done |
| TASK-71 | 93.2 | #1 a root file is mutated in a copy only; missing, in `shared/` or outside the copy is invalid | `mutate-root.spec.ts`, "--root mutations"; Proof Walk 93.2 #1 | Done |
| TASK-71 | 93.2 | #2 root test files run with `node --test`; the refusals | `mutate-root.spec.ts`, "--root command line", "refusal of a --tests path", "test runs"; Proof Walk 93.2 #2 | Done |
| TASK-71 | 93.2 | #3 killed, SURVIVED, invalid, error and exit codes by the same rules | `mutate-root.spec.ts`, "--root test runs"; Proof Walk 93.2 #3 | Done |
| TASK-71 | 93.2 | #4 the copy is removed, `node_modules` untouched | `mutate-root.spec.ts`, "--root removal of the copy" and the snapshot check of every root run; Proof Walk 93.2 #4 | Done |
| TASK-71 | 93.2 | #5 the header says how root mode is called and that it does not build the Worker | The header's lines; Proof Walk 93.2 #5 | Done |
| TASK-71 | 93.3 | #1 a stop ends the test run, removes the copy, exits 130 or 143 | `mutate-stop.spec.ts`; Proof Walk 93.3 #1, a group Ctrl+C among its four stops | Done |
| TASK-71 | 93.3 | #2 one stop line with the count, no summary | `mutate-stop.spec.ts`; Proof Walk 93.3 #2 | Done |
| TASK-71 | 93.3 | #3 the checkout is unchanged by a stopped run | `mutate-stop.spec.ts`, the snapshot checks; Proof Walk 93.3 #3 | Done |
| TASK-71 | 93.3 | #4 the header says what a stopped integration run leaves | The header's lines; Proof Walk 93.3 #4 | Done |

Both Reviewers marked all 14 criteria proven.

## Build

| Task | Contract | Facts the writer marked as not run | Referee Rounds | Task commit |
|---|---|---|---|---|
| 93.1 | C1 to C14 | 4, all run by the Team lead; C8 corrected (a test's name inside `describe` blocks) | 1, green | `9d39a6e` |
| 93.2 | C1 to C11 | 3: two run by the Team lead and hold; the Windows junction not run, recorded in the Milestone Notes with its source | 1, green | `c5fb6b7` |
| 93.3 | C1 to C10 | The signal facts run by the Team lead from inside a Vitest worker, and hold; a signal after the last test process and everything about Windows not run, recorded in the Milestone Notes with Node's documentation | 1, green; the stop tests passed 4 runs of 4 | `5dd9125` |

Each approved contract is in its Task's entry.

## Harden

- **Edge-case Search.** 26 mutations of the runner, run through the runner itself against the Tasks' tests: 12 killed, 14 survived. 13 tests added; all 14 then killed. No defect found in the runner.
- **Proof Walk.** [proof-walk-milestone-2/](proof-walk-milestone-2/): `walk.mjs` runs the real runner on this repository once for each of the 14 criteria and checks each result itself; `output.txt` is its output on the code's last change, 84 checks, "All proofs PASS."; `able-to-fail.txt` records 17 breaks made one at a time in a scratch clone, each criterion going FAIL under at least one. Run it from the repository root with `TEST_DATABASE_URL` set; it takes about half a minute to a minute.
- **Milestone Tidying.** No behaviour changed: 1127 unit tests and the walk green before and after.

## Review

Round limit 3. Each Round's brief, word for word, and its report with what was decided are in [review/](review/).

| Round | Verdict | Findings |
|---|---|---|
| 1 | CHANGES NEEDED | 2 Required, 1 Optional, 3 FYI. Both Required fixed, each with tests; the Optional taken in part |
| 2 | APPROVE | 2 Optional, 1 Nit, 2 FYI. The two Optional and the Nit taken after the approval |

**Fixed after the approval, read by no Reviewer, for the Manager to check in Examine** (commit `f01d1a6`, `git diff 4ec9e39..f01d1a6`):

1. The check for a root `--tests` file with no test compares real paths, not spellings: `tests/./add.test.mjs` was refused with a false message. Two tests of the spellings, one that a link to a test file stays refused before the baseline.
2. The exclusion of the runner's own tests names its three files, `tests/unit/mutate-{narrowing,root,stop}.spec.ts`, in place of `tests/unit/mutate-*.spec.ts`. One test that another spec whose name starts with `mutate-` still runs.
3. The Proof Walk's records: one sentence in `able-to-fail.txt`, the time and one reason in the header comment of `walk.mjs`.

Seven mutations of those fixes, run through the runner: 5 killed, 2 survived. The two survivors: `ran` built without resolving real paths, which no test here can reach, since the copy's path is already real; and a test file that removes itself during the baseline, which is refused today and has no test.

## Decisions the Manager may want to see

- **The runner leaves its own tests out of whole-unit runs.** Round 1's Reviewer measured them at 20 s of the unit project's 21 s. They stay in the unit project, as Task Examination approved; the runner passes Vitest an exclusion unless the list holds a mutation of `scripts/mutate.mjs` or `--tests` is given. Measured after: about 5 s for each unit run.
- **A stopped run whose `node_modules` link could not be removed safely exits 2,** not 130 or 143: the copy is left in place and named on stderr.
- **Root mode copies the repository less `.git`, every `node_modules`, `dist` and `.review-*`.** So it copies git-ignored files such as `.env` into its scratch copy, which is inside the same checkout, git-ignored, and removed at the end.

## Left unpinned or not run, with reasons

- **Windows.** No session here can run it. The header and the Milestone Notes say what is promised there, from Node's documentation: Ctrl+C only. The stop tests are skipped on Windows. The root link uses the call shared mode already makes.
- **The 10-second SIGKILL** of a test process that ignores SIGTERM: a test would take 11 seconds. The Implementer ran it by hand with a stand-in.
- **A stop signal after the last test process,** and the listeners staying installed during the removal: timing races.
- **The failure-name fallback** when every failure is a parent's: no natural way found to stage it.
- **Glob characters in a root `--tests` file name:** `node --test` reads its file arguments as patterns. Recorded in TASK-93.2's entry.
- **A unit run stopped while the runner's own tests run** leaves `mutate-fixture-*` folders in the temp directory. Since Round 1's fix that happens only to a run that mutates the runner or names those specs; the header says how to remove them.

## The Machinery's text about the runner

Not changed here, by the Repair's plan: "Mutation checks" in `.claude/agents/reviewer.md`, the Edge-case Tester's profile, and the conventions still describe the old command line. Repair Milestone 3 changes them (TASK-74); the Milestone Notes list the lines.

## Full verification

Run by the Team lead on `f01d1a6`, with Node 26.15.0 and the installed pnpm 12.25.1.

| Command | Result |
|---|---|
| `node scripts/sync-agents.mjs --check` | Codex agent profiles are up to date |
| `node scripts/check-links.mjs` | 853 files, 1815 links, all resolve |
| `npm test` (root) | 2260 tests, 2260 pass, 0 fail |
| `pnpm run format` (shared) | Checked 151 files, no fixes applied |
| `pnpm run lint` (shared) | Lint passed: 142 files, 112 rules, 5 planted violations reported |
| `pnpm run typecheck` (shared) | exit 0 |
| `pnpm test` (shared, unit) | 1137 tests passed (1072 before the Milestone) |
| `pnpm run build` (shared) | exit 0 |
| `pnpm run test:integration` (shared), with `dockerd` started by hand and the database started by the README's command with the mirror's image | 36 files, 450 tests passed |
| The Proof Walk, from the root | exit 0, 84 checks, All proofs PASS |

The database is the one of Milestone 1's evidence: image `mirror.gcr.io/library/postgres:18`, PostgreSQL 18.7. Not run in a cloud session, as the mechanics file says: the Compose smoke test and an image build.

## Friction

- **A plain Vitest run in a copy with linked `node_modules` writes its caches through the link,** though the conventions' "Tests against a stand-in" says nothing is written into the worktree. Two contract writers and a Tester met it. A Friction Report follows in the Repair's last Milestone.
- **The Reviewer's and the Edge-case Tester's profiles give the mutation steps for PowerShell only** and the old command line; both Reviewers translated them. TASK-74, in Repair Milestone 3.
- **Agents that run at once share one temp directory,** so one agent's leftover fixtures show up in another's check; two were told apart only by their times.

## Cost

Tokens, tool calls and time of each agent, from the harness.

| Agent | Tokens | Tool calls | Time |
|---|---|---|---|
| Implementer, contract of 93.1 | 78,444 | 41 | 344 s |
| Tester, 93.1 | 78,017 | 26 | 311 s |
| Implementer, code of 93.1 | 57,491 | 30 | 210 s |
| Referee, 93.1 | 23,256 | 5 | 62 s |
| Implementer, contract of 93.2 | 105,914 | 26 | 413 s |
| Tester, 93.2 | 95,927 | 33 | 334 s |
| Implementer, code of 93.2 | 85,540 | 28 | 351 s |
| Referee, 93.2 | 30,060 | 7 | 68 s |
| Implementer, contract of 93.3 | 124,842 | 36 | 518 s |
| Tester, 93.3 | 93,889 | 52 | 423 s |
| Implementer, code of 93.3 | 68,834 | 40 | 375 s |
| Referee, 93.3 | 33,835 | 12 | 92 s |
| Edge-case Tester, Harden and the Proof Walk | 307,716 | 184 | 3,950 s |
| Polisher | 154,502 | 71 | 686 s |
| Reviewer, Round 1 | 179,255 | 47 | 1,015 s |
| Implementer, fixes after Round 1 | 106,828 | 43 | 451 s |
| Reviewer, Round 2 | 155,811 | 38 | 570 s |
| Implementer, fixes after Round 2 | 94,874 | 42 | 597 s |
