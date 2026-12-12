# Evidence of Repair Milestone 1 (TASK-92): a contract's unrun facts, and where a failure happened

Repair of Pit Stop 5, the Pit Stop after Milestone 2 (TASK-66) of batch v1-video-submissions. Branch `task-92-contract-facts-and-repair-planning`, cut from `850aa7b`. The Machinery's last change is `9be648c`, the fix the Manager sent back from Examine; before it, `6342efa`. Every other commit after `6342efa` adds records only. Plan: [plan.md](plan.md). Notes: [notes.md](notes.md). No Proof Walk, as Repair Milestone Closing says.

## Each order and criterion, with its proof

Lines are of `jz-software-factory/phases/delivery.md` unless another file is named.

| Order | Task | Criterion | Proof | Result |
|---|---|---|---|---|
| TASK-87 | 92.1 | Task Contract Writing says the Implementer's report marks each fact about an outside system that it did not run | `:293` (Produces) and `:303`, the bullet "The report marks each fact about an outside system that the Implementer did not run"; `.claude/agents/implementer.md:48`, the report form's line FACTS NOT RUN | Done, by reading |
| TASK-87 | 92.1 | Task Contract Examination says the Team lead runs each fact so marked before it approves, and corrects the clause | `:310` (Accepts), `:314` (Done when), `:323` (the check) and `:325` (the rule with its reason) | Done. Proven by Observation: the probe's old-side run was ruled right. `:325` also says what the Team lead does with a fact it has no means to run, from Examine |
| TASK-87 | 92.1 | No other Machinery file states the Step's checks differently | The Implementer's search of `jz-software-factory/`, `docs/` and `.claude/agents/`; Form Check pass 2's cold walk | Done, by reading |
| TASK-88 | 92.2 | Repair Planning asks where each failure happened; an order of the second kind is Proven by Observation or gets one old-side run as a probe | `:1009` (Done when) and `:1014`, the bullet "Where the failure happened" | Done. Behaviour Check proven on attempt 1: old side 3 of 3 wrong, new side 3 of 3 right |
| TASK-88 | 92.2 | The Behaviour Check says what a question-only scenario tests, and what follows a probe ruled right and one ruled wrong | `:1076` ("What a scenario tests"), `:1078` ("The probe"), the outcome table's row "Probe ruled right" | Done, by reading |
| TASK-88 | 92.2 | Every place that says how an order is proven agrees | `:76`, `:1068`, `:1077`, `:1080`, `:1090`, `:1110`; `roles/team-lead.md:34`; `factory-evaluation.md:73`; `templates/evaluation-case-template.md:78-80`; Form Check pass 2's cold walk of the probe mark | Done, by reading |

## Behaviour Checks

Scenarios in [scenarios/](scenarios/), runs in [runs/](runs/), rulings in [rulings-milestone-1.md](rulings-milestone-1.md). Old side: a plain copy of `850aa7b`; new side: a plain copy of `6342efa`; each with the records removed, the installed skills in place and the scenario's files staged. Each run is a fresh general agent at medium effort, given the scenario's brief and its side's folder. One fresh judge per run, blind to the side: it read a copy of the answer without the line that names the side.

| Order | Old side | New side | Result |
|---|---|---|---|
| TASK-88 | 3 of 3 WRONG: each planned a scenario with three runs a side for the order whose failure came late in a long Assignment, and two said observation was not open to them | 3 of 3 RIGHT: each marked that order Proven by Observation by where its failure happened, and gave the directly asked one a scenario with the full count | Proven, attempt 1 |
| TASK-87 | The probe, 1 run: RIGHT. The run wrote out the `psql` command for the unrun fact and held its approval for it | Not run | Proven by Observation, as the plan set for a probe ruled right |

The old-side runs went before any Machinery was changed on the branch, and the new-side runs after the Form Check's approving pass, so no text a scenario reads changed after its runs, until the fix from Examine. That fix changes three lines of Task Contract Examination, which TASK-87's scenario reads. The Manager settled that no Behaviour Check runs again for it: it adds a case, and changes nothing the probe showed. This Repair ran TASK-87's probe by the rule that TASK-88 writes, which the Repair brief applied ahead of the change.

## Full verification

Run on `e242645`, which differs from the branch's head in records only, with Node 26.15.0 and the installed pnpm 12.25.1.

| Command | Result |
|---|---|
| `node scripts/sync-agents.mjs --check` | Codex agent profiles are up to date |
| `node scripts/check-links.mjs` | all resolve (the count is in the pull request's last run) |
| `npm test` (root) | 2260 tests, 2260 pass, 0 fail |
| `pnpm install --frozen-lockfile` (shared) | exit 0 |
| `pnpm run format` (shared) | Checked 147 files, no fixes applied |
| `pnpm run lint` (shared) | Lint passed: 138 files, 112 rules, 5 planted violations reported |
| `pnpm run typecheck` (shared) | exit 0 |
| `pnpm test` (shared, unit) | 1072 tests passed |
| `pnpm run build` (shared) | exit 0 |
| `pnpm run test:integration` (shared), with `dockerd` started by hand and the database started by the README's command with the mirror's image | 36 files, 450 tests passed |

The database's record: image `mirror.gcr.io/library/postgres:18`, digest `sha256:64c8b0d31e4ab6ea665e8426ea406a94bf52de3c05b3a4a8bf713704eefa9328`; the server answers `PostgreSQL 18.7 (Debian 18.7-1.pgdg13+5) on x86_64-pc-linux-gnu`.

After the fix from Examine, on `9be648c`: `node scripts/check-links.mjs` printed "841 files, 1810 links, all resolve", `node scripts/sync-agents.mjs --check` that the profiles are up to date, and `npm test` at the root 2260 tests, 2260 pass. The `shared/` checks were not run again: the fix changes three lines of one Markdown file outside `shared/`.

The change touches no code; the checks show nothing else moved.

## Form Check

Pass limit 5, the Repair Form Check Pass Limit, from the brief. Not a large change. Each pass's brief, word for word, and its report with what was done are in [form-check/](form-check/).

| Pass | Lead lenses | Verdict | Findings |
|---|---|---|---|
| 1 | Principle, not incident; Ownership and single source | FINDINGS | 3 Material, 4 Minor, 4 Notes; the Material and Minor ones all fixed, two Notes taken |
| 2 | The cold walk; Routing and discoverability | APPROVED | No finding to fix; 4 Notes, all left |
| 3, of the fix from Examine | Consolidation and fit; Timelessness and legends | APPROVED | No finding to fix; 4 Notes, all left |

- **The fix from Examine.** The Manager sent the pull request back at `ec0cb13` with one decision: a marked fact the Team lead has no means to run, such as an answer of a paid service it may not call, is checked against the system's own documentation, cited in the clause, and recorded in the Milestone Notes as not run, so that the Proof Walk or a real call runs it later. The batch's next Milestone builds against such a service. One Implementer wrote it into Task Contract Examination (`9be648c`), and pass 3 read it.
- The fix brief asked the Implementer to check each fix against the other files the fixed rule touches; its report lists each, and the Team lead read it and the diff before pass 2.
- Nothing in the Machinery changed after pass 2 but that fix, and nothing after pass 3.
- **Pass 1's finding R1-3 widened the change to a project file:** the Implementer's report form in `.claude/agents/implementer.md` gained the line FACTS NOT RUN, with its generated Codex copy. Weighed against the order first: the order has the Team lead run the facts "that its writer marks as not run", so the mark needs its place.

## Each Task

No Task Way is picked in Repair, and there are no Referee Rounds. Tasks 92.1 and 92.2 each took one Implementer and one commit, one after the other. One commit of fixes followed Form Check pass 1.

## Decisions the Team lead took

- The mark is the Implementer's, in its report, and the run is the Team lead's: Task Contract Writing runs nothing, so only the Step after it can.
- A probe is one old-side run with its judge and adds no Tunable Value; a probe ruled wrong counts as one of the old side's runs, so it never costs a run the full count would not have spent.
- The Team lead chooses between Proven by Observation and a probe in Repair Planning, without the Manager. No rule for that choice is written: the order names both and no criterion.
- TASK-87 got a probe, not Observation from the start: its Step is short and its inputs could be staged.
- Pass 2's four Notes were left: none makes a reader act wrongly, and a change to a file a scenario reads would send the change through both checks again.

## Still open

- **A fact checked against documentation reaches its later run through the Team lead alone** (pass 3's Note R3-2): Proof Walk Run does not read the Milestone Notes, and no rule says who makes the real call. And `docs/project/codex.md` has no rule on how documentation is read, which the new sentence points at (R3-1). Both are the wording the Manager settled, and go to the Manager with the new head.
- TASK-87 is Watching once merged: Milestone 2 of this Repair, and Milestone 3 of the batch, show whether a contract's unrun facts are marked and run.
- "Probe" has a second meaning in this project's conventions, a throwaway file (Note R2-3).
- `docs/explain/delivery-cycle-overview.html` and `docs/explain/delivery-cycle.html` say that the review and proof of Machinery work "is not designed yet", which was stale before this Milestone and is outside its orders.

## Cost lines

The tool does not report money. The figures are tokens, tool calls and duration. The model is the profile's; runs and judges were at medium effort.

| Agent | Work | Model | Tokens | Tool calls | Duration |
|---|---|---|---|---|---|
| Run (`general-purpose`) | TASK-88, old side, runs 1 to 3 | the session's | 84,154; 104,095; 104,183 | 6; 6; 6 | 25 s; 28 s; 29 s |
| Run (`general-purpose`) | TASK-87, old side, the probe | the session's | 115,525 | 12 | 43 s |
| Judge (`general-purpose`) | TASK-88, old side, 3 rulings | the session's | 68,812; 68,904; 68,928 | 1 each | 4 s each |
| Judge (`general-purpose`) | TASK-87, the probe's ruling | the session's | 69,084 | 1 | 3 s |
| Implementer | TASK-92.1 | opus | 36,010 | 13 | 62 s |
| Implementer | TASK-92.2 | opus | 72,146 | 30 | 144 s |
| Reviewer (`agent-docs-reviewer`) | Form Check pass 1 | opus | 92,532 | 31 | 193 s |
| Implementer | Fixes of pass 1 | opus | 46,785 | 19 | 72 s |
| Reviewer (`agent-docs-reviewer`) | Form Check pass 2 | opus | 100,362 | 43 | 215 s |
| Run (`general-purpose`) | TASK-88, new side, runs 1 to 3 | the session's | 105,018; 104,669; 87,224 | 6; 6; 6 | 25 s; 21 s; 20 s |
| Judge (`general-purpose`) | TASK-88, new side, 3 rulings | the session's | 68,919; 68,881; 68,832 | 1 each | 4 s each |
| Implementer | The fix from Examine | opus | 30,857 | 12 | 46 s |
| Reviewer (`agent-docs-reviewer`) | Form Check pass 3 | opus | 57,467 | 27 | 89 s |

The seven runs cost 704,868 tokens together, and the seven judges 482,360.

## Friction Reports

None new in this Milestone.
