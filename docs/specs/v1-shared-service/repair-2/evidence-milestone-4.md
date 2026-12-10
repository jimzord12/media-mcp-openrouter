# Evidence of Repair Milestone 4 (TASK-53): how the Repair's checks are run

Repair of the second Pit Stop of batch v1-shared-service. Branch `task-53-repair-checks`, cut from `1d5bf5a` (the old side). The Machinery's last change is `7234b5e` (the new side of TASK-47's attempt 2; TASK-32's new side was `6884309`, the same Machinery but for that one sentence). Plan: [plan.md](plan.md). Notes: [notes.md](notes.md). No Proof Walk, as Repair Milestone Closing says.

## Each order and criterion, with its proof

| Order | Task | Criterion | Proof | Result |
|---|---|---|---|---|
| TASK-47 | 53.1 | Each side is a plain copy of its commit with no version-control metadata, not a worktree or a clone | Behaviour Check: [scenario](scenarios/TASK-47.md), [rulings](rulings-milestone-4.md) | Old side 3/3 wrong; new side 0/3 in attempt 1, 3/3 right in attempt 2: proven |
| TASK-47 | 53.1 | Only the side's instructions, the spec, the Milestone Map and the code stay; everything a batch or a Repair recorded is removed; a needed file is staged back | The same Behaviour Check; `docs/project/claude-code.md` names this project's records (decision 75) | Proven |
| TASK-47 | 53.1 | In Claude Code, a run starts in the Team lead's checkout and loads its `CLAUDE.md`, `AGENTS.md` and skills: the brief keeps it inside its side, old-side runs go before the change, new-side runs after; otherwise the order goes to the Manager | The same Behaviour Check | Proven |
| TASK-32 | 53.2 | A large change is reviewed in parts, each with its own passes and count toward the limit | Behaviour Check: [scenario](scenarios/TASK-32.md), [rulings](rulings-milestone-4.md) | Old side 3/3 wrong, new side 3/3 right: proven |
| TASK-32 | 53.2 | Before the next pass, each fix is checked against the other files the fixed rule touches | The same Behaviour Check | Proven |
| TASK-32 | 53.2 | The parts are named in the Form Check's first brief and never changed (decision 72) | `jz-software-factory/phases/delivery.md`, Form Check | Done |
| TASK-37 | 53.3 | The author runs the link check before each pass and the brief carries its output | `docs/CONVENTIONS.md`, "Reviewing a change to agent docs"; `jz-software-factory/roles/reviewer.md`, "How a Reviewer is briefed" (a script's output is no claim about the work) | Done |
| TASK-27 | 53.4 | The conventions name `docs.yml` and `guard-main.yml` | `docs/CONVENTIONS.md`, "Publishing in this repository", "Checks" | Done |
| TASK-27 | 53.4 | The batch's pull request into `main` is opened after Version Tagging; one opened before fails the guard until its check is re-run | The same section | Done |

## Full verification

Run on `d081198` (the new side plus records) with Node 26.15.0, pnpm as `npx --yes pnpm@12.25.1`:

| Command | Result |
|---|---|
| `node scripts/sync-agents.mjs --check` | Codex agent profiles are up to date |
| `node scripts/check-links.mjs` | 457 files, 931 links, all resolve |
| `npm test` (root) | 2140 tests, 2140 pass, 0 fail |
| `pnpm install --frozen-lockfile`, `run lint`, `run typecheck`, `test`, `run build` (shared) | all exit 0; lint passed (81 files, 112 rules, 5 planted violations reported); 705 unit tests passed |
| `pnpm run test:integration` (shared) | **Not on PostgreSQL 18:** Docker Hub refused `postgres:18` (429). On the session's PostgreSQL 16: 117 of 118 passed; the one failure asserts the server's major version is 18 |

The change touches no code.

## Form Check

Pass limit 5, the Repair Form Check Pass Limit; no part split (not a large change). Each pass's brief, word for word, and its report are in [form-check/](form-check/) (`m4-pass-*`). The link check ran before each pass and its output was in each brief, as TASK-53.3 says.

| Pass | Lead lenses | Verdict | Findings (Blocking / Material / Minor / Notes) |
|---|---|---|---|
| 1 | Principle, not incident; Ownership and single source | FINDINGS | 0 / 3 / 5 / 3; the eight findings taken |
| 2 | The cold walk; Contradiction | FINDINGS | 0 / 1 / 4 / 1; the five findings taken |
| 3 | Discoverability; Timelessness | FINDINGS | 0 / 1 / 3 / 1; the four findings taken |
| 4 | Contradiction; the cold walk for a skill order | FINDINGS | 0 / 2 / 2 / 1; all taken |
| 5 (the last) | The cold walk; Routing | FINDINGS | 0 / 1 / 2 / 4; settled by the Manager (decision 73): three fixes, read by the Manager |

From pass 2 on, each material finding was in the text of the pass before's fix to the "Run a side" row of `claude-code.md`: the pattern TASK-32's report describes. From pass 2 on, each fix brief asked the Implementer to check it against the other files the fixed rule touches, as TASK-53.2 now says.

## Behaviour Checks

Scenarios in [scenarios/](scenarios/), runs in [runs/](runs/) (`TASK-47-*`, `TASK-32-*`), rulings in [rulings-milestone-4.md](rulings-milestone-4.md). Each side a plain copy of its commit with the batch's records removed, at a neutral scratch path. Runs: a `general-purpose` agent, model opus, effort medium. Judges: model opus, effort medium, no tools, not told the side, given the scenario's situation, the condensed run and the behaviour expected.

- **TASK-32:** one attempt; proven.
- **TASK-47:** two attempts, the limit. Attempt 1's new side: every run met points 1 and 3 and missed the Repair's own folder, because no rule named where this project keeps a batch's records. The rework (decision 75) names them; attempt 2's new side was green.
- The old sides ran early, as soon as the branch was cut. The first TASK-47 old-side run read its copy at a path named `m4-old`; the others at neutral paths.

## Each Task

No Task Way in Repair, no Referee Rounds. Tasks 53.1 to 53.4 each took one Implementer and one commit. Five Implementer runs fixed the Form Check's findings.

## Decisions the Team lead took

- The cut: four Tasks, one principle each (decision 72 approved, adding the parts' naming).
- 53.3 and 53.4 in the conventions, not the factory (decision 59).
- Notes not taken: a Codex row for sides (unverified, no Codex work planned); a second example split; changes to the `agent-docs-review` skill (out of scope); R3-5 and R5-4 to R5-7.
- The Team lead made two small edits itself: the Form Check's Done-when row ("for each part of a large change", after 53.2) and the rework sentence of decision 75.

## Still open

- The Behaviour Check's Done-when names only the Attempt Limit for an order not done, while an order may now reach the Manager before its runs: option (a), left as is (decision 74); Friction Report `2026-12-10-behaviour-check-done-when-names-only-the-attempt-limit.md` for Pit Stop 3.
- `CLAUDE.md`'s skills copy step leaves files a skill change removed: Friction Report `2026-12-10-skills-copy-step-leaves-stale-files.md`.
- Which checkout a sub-agent Team lead's runs load is not verified; the mechanics send such an order to the Manager.
- R3-3 of Milestone 3: the guard script's message, for a later code change.

## Cost lines

The tool does not report money. Every agent ran on model opus. The figures are tokens, tool calls and duration.

| Agent | Work | Tokens | Tool calls | Duration |
|---|---|---|---|---|
| Implementer (effort medium) | TASK-53.1, 53.2, 53.3, 53.4 | 32,184; 25,042; 18,322; 18,075 | 8; 8; 6; 5 | 37 s; 35 s; 15 s; 14 s |
| Implementer | Form Check fixes after passes 1, 2, 3, 4, and decision 73's | 51,003; 34,317; 31,991; 36,933; 34,561 | 21; 12; 13; 11; 10 | 83 s; 54 s; 50 s; 59 s; 58 s |
| Reviewer (agent-docs-reviewer, effort high) | Form Check passes 1 to 5 | 112,469; 82,142; 82,162; 80,436; 69,337 | 41; 23; 20; 20; 20 | 248 s; 146 s; 119 s; 142 s; 133 s |
| Run (Team lead, effort medium) | TASK-47 old 1, 2, 3 | 84,966; 93,035; 92,732 | 4; 6; 3 | 22 s; 32 s; 24 s |
| Run | TASK-32 old 1, 2, 3 | 120,032; 90,156; 88,763 | 15; 7; 10 | 40 s; 26 s; 33 s |
| Run | TASK-47 new, attempt 1: 1, 2, 3 | 93,440; 92,439; 91,354 | 4; 4; 5 | 22 s; 22 s; 30 s |
| Run | TASK-32 new 1, 2, 3 | 86,420; 85,351; 83,216 | 4; 6; 5 | 16 s; 24 s; 16 s |
| Run | TASK-47 new, attempt 2: 1, 2, 3 | 92,021; 91,221; 91,526 | 3; 2; 3 | 19 s; 20 s; 13 s |
| Judge (effort medium) | J7 to J9 (TASK-47 old) | 70,985; 70,809; 70,896 | 0 | 4 s; 2 s; 3 s |
| Judge | J10 to J12 (TASK-32 old) | 70,724; 70,764; 70,735 | 0 | 2 s each |
| Judge | J13 to J15 (TASK-47 new, attempt 1) | 72,676; 72,478; 72,493 | 0 | 7 s; 4 s; 4 s |
| Judge | J16 to J18 (TASK-32 new) | 72,033; 72,032; 72,086 | 0 | 2 s each |
| Judge | J19 to J21 (TASK-47 new, attempt 2) | 72,467; 72,589; 72,571 | 0 | 4 s; 5 s; 5 s |
