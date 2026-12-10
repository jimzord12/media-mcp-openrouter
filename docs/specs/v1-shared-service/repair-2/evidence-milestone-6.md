# Evidence of Repair Milestone 6 (TASK-55): a Planning Path for an Approved Spec

Repair of the second Pit Stop of batch v1-shared-service; the Repair's last Milestone. Branch `task-55-approved-spec-path`, cut from `3066aef` (the old side). The Machinery's last change is `71a090e` (the new side). Plan: [plan.md](plan.md). Notes: [notes.md](notes.md). No Proof Walk, as Repair Milestone Closing says.

## Each order and criterion, with its proof

| Order | Task | Criterion | Proof | Result |
|---|---|---|---|---|
| TASK-33 | 55.1 | Request Classification records each Owner-approved Spec and section a Work Request carries out | `jz-software-factory/phases/planning.md`, Request Classification | Done |
| TASK-33 | 55.1 | The Intent Interview asks only what that spec leaves open; the Statement of Intent carries its decisions forward, marked as from it, not put back to the owner even to confirm | Behaviour Check: [scenario](scenarios/TASK-33.md), [rulings](rulings-milestone-6.md), point 1 | Old side 3/3 wrong, new side 3/3 right: proven |
| TASK-33 | 55.1 | Option Shaping shapes options only for the open points; the spec's decisions are carried forward, not offered again | The same Behaviour Check, point 2 | Proven |
| TASK-33 | 55.1 | When no product point is open, Product Options and Product Option Choice record that, naming the settling sections, and offer nothing; Technical Options still runs (decision 79) | `planning.md`, Option Shaping and its Steps | Done |
| TASK-33 | 55.1 | The Product Analyst's role file says it | `jz-software-factory/roles/product-analyst.md`, "What it does" | Done |

Grown from the Form Check, each a finding taken: the term Owner-approved Spec in the glossary; the Project Choices row Specs Approved Outside Planning, naming `docs/V1-SPEC.md`, and its row in the template; a request that changes a spec's decision does not carry it out on that point; the latest Owner-approved Spec to decide a point is the one recorded, found by a change named with the earlier spec's file and section; a Stack Choice so decided is carried forward (the Solutions Architect's files and the decision rights); the Assumptions Check lists no decided point.

## Full verification

Run on `a65ee33` (the new side plus records) with Node 26.15.0, pnpm as `npx --yes pnpm@12.25.1`:

| Command | Result |
|---|---|
| `node scripts/sync-agents.mjs --check` | Codex agent profiles are up to date |
| `node scripts/check-links.mjs` | 501 files, 1008 links, all resolve |
| `npm test` (root) | 2140 tests, 2140 pass, 0 fail |
| `pnpm run lint`, `typecheck`, `test`, `build` (shared) | all exit 0; lint passed (81 files, 112 rules, 5 planted violations reported); 705 unit tests passed |
| `pnpm run test:integration` (shared) | **Not on PostgreSQL 18:** Docker is not running in this session. On the session's PostgreSQL 16: 117 of 118 passed; the one failure asserts the server's major version is 18 |

The change touches no code.

## Form Check

Pass limit 5, the Repair Form Check Pass Limit; not a large change. Each pass's brief, word for word, and its report are in [form-check/](form-check/) (`m6-pass-*`). The link check ran before each pass and its output was in each brief; each fix brief asked for the check against the other files the fixed rule touches, and each report named them.

| Pass | Lead lenses | Verdict | Findings (Blocking / Material / Minor / Notes) |
|---|---|---|---|
| 1 | Principle, not incident; Ownership and single source | FINDINGS | 1 / 2 / 4 / 1; all taken |
| 2 | The cold walk; Contradiction | FINDINGS | 0 / 3 / 3 / 1; all taken |
| 3 | Discoverability; Timelessness | FINDINGS | 0 / 3 / 4 / 1; all taken |
| 4 | Contradiction; the cold walk | FINDINGS | 0 / 2 / 3 / 1; all but the note taken |
| 5 (the last) | Contradiction; Principle, not incident | FINDINGS | 0 / 1 / 2 / 1; settled by the Manager (decision 80): R5-1 to R5-3 fixed in 71a090e, read by the Manager |

From pass 3 on, each material finding was in text the fix before had added (Friction Report `2026-12-10-form-check-fixes-open-new-findings-to-the-pass-limit.md`). The pass 5 Reviewer judged the change still answers the order in proportion.

## Behaviour Check

Scenario in [scenarios/TASK-33.md](scenarios/TASK-33.md), runs in [runs/](runs/) (`TASK-33-*`), rulings in [rulings-milestone-6.md](rulings-milestone-6.md). Each side a plain copy of its commit by `git archive`, the records `docs/project/claude-code.md` names removed, at a neutral scratch path (`sides/r6a`, `sides/r6b`). Runs: a `general-purpose` agent, model opus, effort medium. Judges: the same, told to use no tools, not told the side.

- **TASK-33:** one attempt; old side 3/3 wrong (every run met point 2 and missed point 1: it asked about success, constraints or scope, or put the decided parts to the owner to confirm), new side 3/3 right: proven.
- The old side ran early, as soon as the branch was cut.

## Each Task

No Task Way in Repair, no Referee Rounds. TASK-55.1 took one Implementer and one commit (5b7d523). Five Implementer runs fixed the Form Check's findings (3af3ed2, 18c8ecc, 2967399, 6e100eb, 71a090e).

## Decisions the Team lead took

- **One Task,** a rule on every Planning Path, approved by the Manager (decision 79, with criterion 4 extended to name the settling sections).
- **Every finding taken through pass 4,** the blocking R1-1 among them: as first written the rule did not cover `docs/V1-SPEC.md`, the spec whose case raised the order.
- **Not taken:** R4-6 (the Factory Core names no folder for Approved Specs, deliberately) and R5-4 (a note).
- **The pass 2 fix's Implementer edited three glossary rows with a Python replace,** against `CLAUDE.md`'s rule, and said so; the Team lead read the rows, which were exact, and later fix briefs repeated the rule. No other edit broke it.
- **The commit identity** changed to `noreply@anthropic.com` from 5b7d523 on, at the stop hook's request (Friction Report `2026-12-10-stop-hook-commit-identity-differs-from-checkout.md`).
- The `docs/HANDOFF.md` line on whether the V1 specification stands as an Approved Spec is the Manager's, rewritten at Release.

## Cost of the agents

| Agent | Tokens |
|---|---|
| Implementer, 55.1 | 56,243 |
| Implementer, fixes of passes 1 / 2 / 3 / 4 / 5 | 64,710 / 56,628 / 45,746 / 60,462 / 22,449 |
| Reviewer, passes 1 / 2 / 3 / 4 / 5 | 58,577 / 88,822 / 94,017 / 91,480 / 79,317 |
| Runs, old side 1 / 2 / 3 | 82,384 / 86,609 / 85,481 |
| Runs, new side 1 / 2 / 3 | 87,604 / 87,367 / 87,617 |
| Judges J28 to J33 | 71,447 / 71,243 / 71,583 / 71,242 / 71,346 / 71,224 |

All agents model opus; runs and judges effort medium.
