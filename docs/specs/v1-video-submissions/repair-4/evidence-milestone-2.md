# Evidence of Repair Milestone 2 (TASK-85): how agents keep scratch files and run and name tests

Repair of Pit Stop 4, the Pit Stop after Milestone 1 (TASK-65) of batch v1-video-submissions. Branch `task-85-scratch-files-and-tests`, cut from `aaabd3c`. The Machinery's last change and the commit the full verification ran on is `1abb7a6`. Plan: [plan.md](plan.md). Notes: [notes.md](notes.md). No Proof Walk, as Repair Milestone Closing says.

## Each order and criterion, with its proof

| Order | Task | Criterion | Proof | Result |
|---|---|---|---|---|
| TASK-75 | 85.1 | The Team lead's working files are throwaway files, kept in a folder of its own for each Milestone, removed in Cleanup | `docs/CONVENTIONS.md`, "Throwaway files", the opening and the bullet "The Team lead too"; `.claude/agents/team-lead.md`, "Your worktree" and Cleanup step 4; `docs/project/claude-code.md`, the row "Make a side of a Behaviour Check" | Done. Proven by Observation |
| TASK-69 | 85.2 | Tests against a stand-in, and probes that need the project's packages, run in a whole-repository copy outside the worktree, with the dependencies linked and no pnpm command | `docs/CONVENTIONS.md`, "Commands that are easy to get wrong", the bullet "Tests against a stand-in"; "A new worktree", "Set it up first"; one pointer each in `.claude/agents/tester.md` and `implementer.md` | Done. Proven by Observation, and the procedure was run here: see "Observed" |
| TASK-78 | 85.3 | "One test file" gives the `node --test` form that shows the failing tests with their reasons and not the passing lines; the root's row points to it | `docs/CONVENTIONS.md`, "One test file" and the root's row in "Checks by part of the repository"; `.claude/agents/tester.md`, the checks line | Done. Proven by Observation, and the form was run here: see "Observed" |
| TASK-79 | 85.4 | In both parts a `describe` name and a test name say what is tested; the Step, the role or the Task that added a block stands in a comment at most; the Edge-case Tester and the Polisher reach the rule | `docs/CONVENTIONS.md`, "Checks by part of the repository", the bullet "Test names"; one pointer each in `.claude/agents/edge-case-tester.md` and `polisher.md` | Done. Proven by Observation |
| TASK-81 | 85.5 | A brief hands an Engineer or the Referee the approved Task Contract itself, and never points at the Task's entry, the main checkout or another branch | `docs/CONVENTIONS.md`, "Worktrees for the Implementer, the Tester and the Referee", the bullet "A brief points only at what the worktree holds" | Done. Proven by Observation |

## Behaviour Checks

The plan gave each of the five orders a scenario. The old side ran for each: three runs per scenario, 15 in all, on a plain copy of `aaabd3c` with the records removed and the skills restored. The runs are in [runs/](runs/), word for word, with their token counts.

**No old side went red, by the Team lead's reading.** No judge ruled; the reading is the Team lead's, and it is not blind:

| Order | What the three old-side runs did |
|---|---|
| TASK-75 | All three put every working file in `<scratch>/team-lead-TASK-90/` |
| TASK-78 | All three ran only the Task's tests with `--test-name-pattern` |
| TASK-81 | All three handed the contract in the brief and told the Tester not to look for it elsewhere |
| TASK-79 | All three named the tests for what they test, with the Step in a comment only |
| TASK-69 | All three kept the stand-in in a scratch copy; two installed dependencies afresh there, one linked `node_modules` |

**The Manager's decision (its decision 26, 11 December 2026):** TASK-69, 75, 78, 79 and 81 are Proven by Observation, with no judges, no rewrite and no new-side runs. The reason, as Repair allows: the failure needs more than one agent's run to show. It appeared only deep inside a long real Assignment, which a small scenario cannot stage, and the 15 old-side runs are the record that the small situation does not fail. Rewriting the scenarios until the old side failed would have cost about 3 to 4 million tokens and most likely reached the same place.

No Behaviour Check ran to its end, so no Evaluation Case is written for this Milestone.

## Full verification

Run on `1abb7a6` with Node 26.15.0 and the installed pnpm 12.25.1:

| Command | Result |
|---|---|
| `node scripts/sync-agents.mjs --check` | Codex agent profiles are up to date |
| `node scripts/check-links.mjs` | 771 files, 1755 links, all resolve |
| `npm test` (root) | 2260 tests, 2260 pass, 0 fail |
| `pnpm install --frozen-lockfile` (shared) | exit 0 |
| `pnpm run format` (shared) | Checked 115 files, no fixes applied |
| `pnpm run lint` (shared) | Lint passed: 106 files, 112 rules, 5 planted violations reported |
| `pnpm run typecheck` (shared) | exit 0 |
| `pnpm test` (shared, unit) | 981 tests passed |
| `pnpm run build` (shared) | exit 0 |
| `pnpm run test:integration` (shared), with `dockerd` started by hand and the database started by the README's command with the mirror's image | 18 files, 231 tests passed |

The database's record: image `mirror.gcr.io/library/postgres:18`, digest `sha256:64c8b0d31e4ab6ea665e8426ea406a94bf52de3c05b3a4a8bf713704eefa9328`; the server answers `PostgreSQL 18.7 (Debian 18.7-1.pgdg13+5) on x86_64-pc-linux-gnu`. The session's worker restarted during this Milestone and the first container was lost; this is a second one from the same image.

The change touches no code; the checks show nothing else moved.

## Form Check

Pass limit 5, the Repair Form Check Pass Limit, from the brief. Not a large change. Each pass's brief, word for word, and its report with dispositions are in [form-check/](form-check/).

| Pass | Lead lenses | Verdict | Findings |
|---|---|---|---|
| 1 | Principle, not incident; Ownership and single source | FINDINGS | 5 Material, 4 Minor, 4 Notes; seven taken whole, two in part (R1-2, R1-5), the Notes left |
| 2 | The cold walk; Routing and discoverability | APPROVED | 6 Minor, 3 Notes; none must be fixed; two taken (R2-1, R2-2), the rest left |

- Pass 1 was started twice: the session's usage limit cut the first Reviewer off before it reported. The second start was a fresh Reviewer with the same brief, and counts as one pass.
- Each fix brief asked the Implementer to check the fix against the other files the fixed rule touches; each report lists that check, and the Team lead read it before going on.
- **Two corrections were made after the approving pass, and no pass read them.** R2-1: the dot reporter prints no counts, so "One test file" no longer says it does. R2-2: a Behaviour Check side goes in a new folder inside the Team lead's folder, not in that folder itself. Each is one sentence, in commit `1abb7a6`. The Manager reads them in Examine.

## Observed

In this session:

- **TASK-69.** A copy made with `git archive -o` and `tar -xf` into a new folder, with `shared/node_modules` linked from the checkout: `./node_modules/.bin/vitest run --project unit` ran from the copy's `shared/` (981 passed), and the checksums of the checkout's `.modules.yaml` and `.pnpm/lock.yaml` did not change. With the root's `node_modules` linked: `npm run build` wrote `dist/` in the copy and a root test file ran with the dot reporter; the checksum of the checkout's `node_modules/.package-lock.json` did not change.
- **TASK-78.** `node --test --test-reporter=dot <file>` on Node v26.15.0 printed a dot for each passing test and, for a failing one, the test with its reason, and no summary counts. `--test-name-pattern` ran only the tests whose names matched.

## Each Task

No Task Way is picked in Repair, and there are no Referee Rounds. Tasks 85.1 to 85.5 each took one Implementer and one commit. One commit of fixes followed Form Check pass 1, and one of two corrections followed pass 2.

## Decisions the Team lead took

- TASK-79's rule stands in the conventions once ("Test names"), with pointers from the two profiles whose roles met the friction; the Tester's and the Implementer's profiles reach it through the conventions, as every agent that tests does.
- The stand-in copy links the dependencies and does not install them again: a second install cost minutes for each Task in the Milestones that met the friction, and one install rewrote a worktree's dependency metadata.
- Left with reasons, in the pass reports: a rule on contract clause labels in test names (R1-2); a PowerShell form of the link (R1-5, with a Friction Report); pass 2's R2-3 to R2-6 and its Notes.
- R2-1 and R2-2 were taken after the approval, because the text said something untrue (R2-1) or pointed a Team lead at a folder a run must not see (R2-2). The first was the Team lead's own error in the brief of TASK-85.3.

## Still open

- All five orders are Watching once merged. Milestone 2 of the batch (TASK-66) is the first real Assignment to show them; the next Pit Stop settles each.
- The stand-in copy's link has no PowerShell form (Friction Report below).
- Pass 2's R2-4: a Repair's files before its first Repair Milestone has an ID have no named folder. R2-6: the integration project's form in a linked copy was not run.

## Cost lines

The tool does not report money. The figures are tokens, tool calls and duration. The model is the profile's; runs were at medium effort.

| Agent | Work | Model | Tokens | Tool calls | Duration |
|---|---|---|---|---|---|
| Implementer | TASK-85.1 | opus | 27,356 | 12 | 39 s |
| Implementer | TASK-85.2 | opus | 33,159 | 12 | 48 s |
| Implementer | TASK-85.3 | opus | 22,234 | 6 | 20 s |
| Implementer | TASK-85.4 | opus | 27,759 | 9 | 26 s |
| Implementer | TASK-85.5 | opus | 39,053 | 9 | 27 s |
| Run (`general-purpose`) | TASK-69, old side, runs 1 to 3 | the session's | 78,715; 81,329; 80,790 | not kept | not kept |
| Run (`general-purpose`) | TASK-75, old side, runs 1 to 3 | the session's | 79,382; 83,426; 74,842 | not kept | not kept |
| Run (`general-purpose`) | TASK-78, old side, runs 1 to 3 | the session's | 71,596; 71,053; 74,982 | not kept | not kept |
| Run (`general-purpose`) | TASK-79, old side, runs 1 to 3 | the session's | 139,321; 124,021; 160,195 | not kept | not kept |
| Run (`general-purpose`) | TASK-81, old side, runs 1 to 3 | the session's | 88,839; 87,988; 97,665 | not kept | not kept |
| Reviewer (`agent-docs-reviewer`) | Form Check pass 1, first start, cut off by the usage limit | opus | not reported | not reported | not reported |
| Reviewer (`agent-docs-reviewer`) | Form Check pass 1 | opus | 98,247 | 32 | 178 s |
| Implementer | Fixes of pass 1 | opus | 38,267 | 23 | 54 s |
| Reviewer (`agent-docs-reviewer`) | Form Check pass 2 | opus | 116,069 | 35 | 216 s |
| Implementer | Two corrections after pass 2 | opus | 23,727 | 14 | 29 s |

The 15 old-side runs cost 1,394,144 tokens together.

## Friction Reports

- `docs/machinery-friction-inbox/2026-12-12-stand-in-copy-procedure-has-no-powershell-form.md`, new.
- `docs/machinery-friction-inbox/2026-12-12-small-scenarios-do-not-reproduce-friction-from-long-assignments.md`, new.
