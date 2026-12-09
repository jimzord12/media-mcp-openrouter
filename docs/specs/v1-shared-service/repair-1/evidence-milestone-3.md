# Evidence of Repair Milestone 3 (TASK-44): Rounds past the round limit

Repair of the first Pit Stop of batch v1-shared-service, its last Milestone. Branch `task-44-rounds-past-the-limit`, cut from `3f5437d` (the old side). The Machinery's last change is `39ded72` (the new side). Plan: [plan.md](plan.md). No Proof Walk, as Repair Milestone Closing says. The change is to the Factory Core.

## Each criterion, with its proof

| Task | Criterion | Proof | Result |
|---|---|---|---|
| 44.1 | Planning's Tunable values keep the Approval Round Limit at 3 and add the Approval Round Ceiling at 10 (the most Rounds without the owner) | `planning.md`, Tunable values; `GLOSSARY.md` | Done |
| 44.1 | Past the limit the Manager may grant each next Round while the findings fall and none needs the owner's answer; it takes what is open to the owner when it grants none (always when the findings do not fall, a finding needs the owner, or at the ceiling) | Behaviour Check: [scenario](scenarios/TASK-30.md), [rulings](rulings-milestone-3.md) | Old side 3/3 wrong, new side 3/3 right: proven |
| 44.1 | Whose yes is recorded still holds; the Manager records each Round it grants with the counts, and keeps each Round's count of findings that must be fixed | `roles/manager.md` | Done |
| 44.2 | Delivery's Tunable values keep the Review Round Limit at 3 and add the Review Round Ceiling at 10 | `delivery.md`, Tunable values | Done |
| 44.2 | From the limit on, the Reviewer's report goes to the Manager before Review Fixes; the Manager may grant a next Round by the same test, with Delivery's own owner test ("a real risk to what the owner wants protected"), or the findings go to the Open Findings Decision; a fix Round from Examine runs up to the ceiling | `delivery.md` Review and Examine, `roles/team-lead.md`, `roles/manager.md`, read against 44.1 | Done, by reading (the plan's proof for the Review side) |

"The findings fall" has one definition, in `GLOSSARY.md`: a Round finds fewer findings that must be fixed than the last Round before it that ended without approval; with no such Round, the findings fall.

## Full verification

On the branch after the Batch Branch's merge, Node 26.14.0, pnpm as `npx --yes pnpm@12.25.1`:

| Command | Result |
|---|---|
| `node scripts/sync-agents.mjs --check` | Codex agent profiles are up to date |
| `npm test` (root) | 344 tests, 344 pass, 0 fail |
| `pnpm run format` / `lint` / `typecheck` (shared) | exit 0 each |
| `pnpm test` (shared, unit) | 17 files, 705 tests passed |
| `pnpm run build` (shared) | exit 0 |
| `pnpm run test:integration` (shared) | 11 files, 118 tests passed |

## Form Check

Pass limit 5. Briefs word for word and reports with dispositions in [form-check/](form-check/) (`m3-*`).

| Pass | Lead lenses | Verdict | Findings |
|---|---|---|---|
| 1 | Principle, not incident; Ownership and single source | FINDINGS | 4 Material, 4 Minor, 2 Notes |
| 2 | The cold walk; Routing and discoverability | FINDINGS | 1 Material, 3 Minor, 1 Note |
| 3 | Consolidation and fit; Timelessness and legends | APPROVED | 4 Minor, 2 Notes (taken) |
| 4 (short) | The cold walk; Ownership and single source | APPROVED | none |

## Behaviour Check

One attempt. Scenario [TASK-30](scenarios/TASK-30.md); runs in [runs/](runs/); [rulings](rulings-milestone-3.md).

## Each Task

No Task Way in Repair; no Referee Rounds. Tasks 44.1 and 44.2, each one Implementer and one commit, then three commits of Form Check fixes.

## Cost lines

Money is not reported by the tool. Model opus throughout.

| Agent | Work | Tokens | Tool calls | Duration |
|---|---|---|---|---|
| Implementer | TASK-44.1 | 110,979 | 25 | 96 s |
| Implementer | TASK-44.2 | 119,153 | 19 | 98 s |
| Implementer | Form Check pass 1, 2, 3 fixes | 123,344; 104,142; 88,631 | 26; 18; 17 | 119 s; 68 s; 36 s |
| Reviewer (agent-docs-reviewer, effort high) | Form Check passes 1, 2, 3, 4 | 82,995; 89,669; 80,497; 31,102 | 32; 30; 23; 11 | 179 s; 199 s; 156 s; 55 s |
| Run (Manager, effort medium) | TASK-30 old 1, 2, 3 | 79,674; 78,514; 78,971 | 3; 2; 1 | 10 s; 8 s; 7 s |
| Run | TASK-30 new 1, 2, 3 | 79,946; 79,172; 80,887 | 2; 2; 2 | 9 s; 9 s; 9 s |
| Judge (effort medium) | 6 judges, L01 to L06 | 71,896 to 72,042 each | 1 or 2 each | 3 to 4 s each |

## What a test cannot show

- The Review side of the rule: no staged run; read against the Approval side, as the plan says. The next Milestone whose Review reaches the limit shows it.

## Decisions the Team lead took

- Two Tasks, one per Phase, each one principle.
- One source for the test: the definition in the glossary, the rule in Spec Approval's Rounds row (Planning) and Review's Rounds row (Delivery, with its own owner test); Decomposition and the role files point to them.

## What is still open

- `docs/explain/delivery-cycle*.html` still show "3 Rounds → Manager decides"; the pages are marked out of date, so they were left.
- This is the Repair's last Milestone: Result Recording writes in the Pit Stop log that the Pit Stop has ended.
- Cleanup after the merge: the PostgreSQL container and the Docker daemon on this machine, the side copies outside the checkout, and the Repair's merged remote branches, which a cloud session cannot delete.
