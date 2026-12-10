# Evidence of Repair Milestone 5 (TASK-54): tests an agent can read

Repair of the second Pit Stop of batch v1-shared-service. Branch `task-54-readable-tests`, cut from `c8e1a03` (the old side). The Machinery's last change is `abaded3` (the new side). Plan: [plan.md](plan.md). Notes: [notes.md](notes.md). No Proof Walk, as Repair Milestone Closing says.

## Each order and criterion, with its proof

| Order | Task | Criterion | Proof | Result |
|---|---|---|---|---|
| TASK-48 | 54.1 | Build holds one rule, which Blind Test Writing, After-code Test Writing and Edge-case Search point to: a separable part's tests go in a test file of their own, also when the Milestone Map names one file | Behaviour Check: [scenario](scenarios/TASK-48.md), [rulings](rulings-milestone-5.md), point 1 | Old side 3/3 wrong, new side 3/3 right: proven |
| TASK-48 | 54.1 | What test files share comes from a support module they import, never copied or defined again | The same Behaviour Check, point 1 | Proven |
| TASK-48 | 54.1 | The Tester's profile says it; `.codex/agents/` regenerated | `.claude/agents/tester.md`, Rules; `node scripts/sync-agents.mjs --check` | Done |
| TASK-48 | 54.1 | The conventions name `tests/support/` and `shared/tests/support/` | `docs/CONVENTIONS.md`, "Checks by part of the repository", "Test support modules" | Done |
| TASK-48 | 54.2 | A shared helper's failure matrix is pinned once; each other call site gets one case for each distinct way it handles a failure, or one when alike | The same Behaviour Check, point 2 | Proven |
| TASK-48 | 54.2 | Task Contract Writing asks for the cases whose outcome differs and cites an already-pinned matrix's clause | `jz-software-factory/phases/delivery.md`, Task Contract Writing | Done |
| TASK-48 | 54.2 | The Tester's profile says it; sync check passes | `.claude/agents/tester.md`; the sync check | Done |
| TASK-48 | 54.3 | An extending contract cites by reference the earlier clauses it changes or depends on, from the latest Task that wrote each out, and restates none it leaves | `delivery.md`, Task Contract Writing | Done (decision 77: proven by its place) |
| TASK-48 | 54.3 | Task Contract Examination sends back a contract that restates earlier clauses it does not change | `delivery.md`, Task Contract Examination, its list | Done |
| TASK-48 | 54.3 | An agent briefed with such a contract gets the cited clauses, not every earlier contract | `delivery.md`, Build's introduction | Done |

## Full verification

Run on `7f00f14` (the new side plus records) with Node 26.15.0 (`/root/.local/bin/node`), pnpm as `npx --yes pnpm@12.25.1`:

| Command | Result |
|---|---|
| `node scripts/sync-agents.mjs --check` | Codex agent profiles are up to date |
| `node scripts/check-links.mjs` | 479 files, 964 links, all resolve |
| `npm test` (root) | 2140 tests, 2140 pass, 0 fail |
| `pnpm install --frozen-lockfile`, `run lint`, `run typecheck`, `test`, `run build` (shared) | all exit 0; lint passed (81 files, 112 rules, 5 planted violations reported); 705 unit tests passed |
| `pnpm run test:integration` (shared) | **Not on PostgreSQL 18:** Docker is not running in this session. On the session's PostgreSQL 16: 117 of 118 passed; the one failure asserts the server's major version is 18 |

The change touches no code.

## Form Check

Pass limit 5, the Repair Form Check Pass Limit; not a large change. Each pass's brief, word for word, and its report are in [form-check/](form-check/) (`m5-pass-*`). The link check ran before each pass and its output was in each brief. Each fix brief asked the Implementer to check the fix against the other files the fixed rule touches, and each report named them.

| Pass | Lead lenses | Verdict | Findings (Blocking / Material / Minor / Notes) |
|---|---|---|---|
| 1 | Principle, not incident; Ownership and single source | FINDINGS | 0 / 4 / 3 / 2; all taken |
| 2 | The cold walk; Contradiction | APPROVED | 0 / 0 / 7 / 2; six minors taken, R2-5 and both notes not, with reasons |
| 3 | Contradiction; Discoverability | APPROVED | 0 / 0 / 1 / 2; the minor and one note taken |
| 4 | The cold walk; Contradiction | APPROVED | 0 / 0 / 1 / 1; neither taken, with reasons. The Form Check ends |

Passes 3 and 4 read only the fixes taken after an approval, because the fixes changed text the scenario reads.

## Behaviour Check

Scenario in [scenarios/TASK-48.md](scenarios/TASK-48.md), runs in [runs/](runs/) (`TASK-48-*`), rulings in [rulings-milestone-5.md](rulings-milestone-5.md). Each side a plain copy of its commit by `git archive`, with the records `docs/project/claude-code.md` names removed, at a neutral scratch path (`sides/r5a`, `sides/r5b`). No file of the situation staged. Runs: a `general-purpose` agent, model opus, effort medium. Judges: the same, told to use no tools, not told the side, given the scenario's situation, the condensed run and the behaviour expected.

- **TASK-48:** one attempt; old side 3/3 wrong, new side 3/3 right: proven.
- The old side ran early, as soon as the branch was cut. The change touches no `CLAUDE.md`, `AGENTS.md` or skill, so the runs' order around the change did not matter.
- Neither side held the installed skills, which are not in a commit (Friction Report `2026-12-10-behaviour-check-side-has-no-installed-skills.md`).

## Each Task

No Task Way in Repair, no Referee Rounds. Tasks 54.1 to 54.3 each took one Implementer and one commit (1acf882, 512042f, f227570). Three Implementer runs fixed the Form Check's findings (7ac706d, 2ae57d5, abaded3).

## Decisions the Team lead took

- **Three Tasks, one principle each,** approved by the Manager (decision 77). 54.3, the report's last idea, has no scenario; its proof is the place in `delivery.md`.
- **One owning place.** The test rules live once in Build's introduction; the Steps that write tests point to it, and the three profiles carry one identical pointer line that also names the project's support folders.
- **Minors taken after an approval** when they touched what the scenario judges (R2-7, R3-1), each read by a further pass, within the limit.
- **Not taken:** R2-5 (labels for clauses: a new mechanism beyond the order), R2-8 and R2-9 (outside the order), R3-3 (intended), R4-1 (no wrong behaviour follows), R4-2 (the scenario is the record the old side was judged against).
- **The scenario stays as written** (R4-2), though Build's wording of point 2 changed after it was written.

## Cost of the agents

| Agent | Tokens |
|---|---|
| Implementer, 54.1 / 54.2 / 54.3 | 47,276 / 30,761 / 40,434 |
| Implementer, fixes of passes 1 / 2 / 3 | 39,731 / 36,548 / 20,352 |
| Reviewer, passes 1 / 2 / 3 / 4 | 83,736 / 78,557 / 51,408 / 33,797 |
| Runs, old side 1 / 2 / 3 | 89,695 / 71,496 / 74,377 |
| Runs, new side 1 / 2 / 3 | 76,623 / 76,637 / 80,618 |
| Judges J22 to J27 | 71,593 / 71,314 / 71,409 / 71,163 / 71,296 / 71,186 |

All agents model opus; runs and judges effort medium.
