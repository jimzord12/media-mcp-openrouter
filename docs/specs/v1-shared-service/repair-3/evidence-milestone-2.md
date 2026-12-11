# Evidence of Repair Milestone 2 (TASK-62): the checks of a Repair

Repair of the third Pit Stop of batch v1-shared-service. Branch `task-62-repair-checks`, cut from `f8a0ce4` (the old side: PR #93's merge into the Batch Branch). The Machinery's last change is `c94c8e9`. The new side of the Behaviour Check is `5ea104d`, which adds only Form Check records to it. Plan: [plan.md](plan.md). Notes: [notes.md](notes.md). No Proof Walk, as Repair Milestone Closing says.

## Each order and criterion, with its proof

| Order | Task | Criterion | Proof | Result |
|---|---|---|---|---|
| TASK-58 | 62.1 | "Make a side" restores the side's installed skills into it at its own `skills-lock.json`, with the pinned restore the conventions give, and undoes the restore's change to the lock file without Git (`tar -xf <file>.tar -C <dir> skills-lock.json`), as Manager decision 91 asks | `docs/project/claude-code.md`, "Make a side"; Behaviour Check: [scenario](scenarios/TASK-58.md), [runs](runs/), [rulings](rulings-milestone-2.md) | Done. Attempt 2: old side 3/3 wrong, new side 3/3 right: proven. The steps were also tried on a plain copy here: the restore exited 0, and the lock file matched its commit byte for byte after the `tar` re-extract |
| TASK-58 | 62.1 | It says why: the installed skills are not tracked, so an archive leaves them out | The same row of "Make a side" | Done, by reading |
| TASK-59 | 62.2 | The Form Check weighs a fix that would add a new rule or mechanism against the order before the finding is fixed; one that goes beyond the order may be left open with its reason | `jz-software-factory/phases/delivery.md`, Form Check, "A fix that adds a rule is weighed against the order first"; `roles/team-lead.md`, "What it decides"; Behaviour Check: [scenario](scenarios/TASK-59.md), [runs](runs/), [rulings](rulings-milestone-2.md) | Done. Old side 1/3 wrong, new side 3/3 right: proven |
| TASK-59 | 62.2 | It gives the reason: such fixes open new findings pass after pass, in text the order never asked for | The same bullet, "The reason: ..." | Done, by reading |
| TASK-59 | 62.2 | It fits the existing rules on the pass limit and on open findings going to the Manager, without repeating them | The bullet points to Open Findings Decision; the "Done when" row, `roles/team-lead.md` "What it sends up", `roles/manager.md` and `docs/CONVENTIONS.md` carry the left-open finding to the Manager | Done, by reading and the Form Check |

## Full verification

Run on `8316307` (the records of the Behaviour Check on top of `5ea104d`), with Node 26.15.0 and the installed pnpm 12.25.1:

| Command | Result |
|---|---|
| `node scripts/sync-agents.mjs --check` | Codex agent profiles are up to date |
| `node scripts/check-links.mjs` | 589 files, 1081 links, all resolve |
| `npm test` (root) | 2155 tests, 2155 pass, 0 fail |
| `pnpm run lint` (shared) | Biome checked 107 files, no fixes |
| `pnpm run typecheck` (shared) | exit 0 |
| `pnpm test` (shared, unit) | 22 files, 937 tests passed |
| `pnpm run build` (shared) | exit 0 |
| `pnpm run test:integration` (shared), PostgreSQL 18 started by the README's `docker run` line on 127.0.0.1:54330 | 16 files, 198 tests passed; `docker stop` then removed the container |

The change touches no code; the checks show nothing else moved.

## Form Check

Pass limit 5, from the brief. Not a large change. Each pass's brief, word for word, and its report with dispositions are in [form-check/](form-check/). From pass 1 on, each fix that would add a rule was weighed against the order first, as the change itself asks.

| Pass | Lead lenses | Verdict | Findings |
|---|---|---|---|
| 1 | Principle, not incident; Ownership and single source | FINDINGS | 1 Blocking, 2 Material, 2 Minor, 2 Notes; R1-1 to R1-6 taken, R1-7 left, as its report says |
| 2 | The cold walk; Routing and discoverability | FINDINGS | 1 Material, 2 Minor, 2 Notes; R2-1 to R2-4 taken |
| 3 (short, the fixes of pass 2) | Ownership and single source; Consolidation and fit | APPROVED | 1 Minor (R3-1), 1 Note, both left with reasons |

## Behaviour Checks

- **TASK-58:** two attempts. Attempt 1's old side was not red: its brief named the skill, and all three runs restored it. The scenario was rewritten without the name, as the Behaviour Check says for an old side that is not red. Attempt 2 is proven.
- **TASK-59:** one attempt. Proven. The old side's judges split over whether a narrower sentence added after weighing is a fix. The change says it is weighed the same way, and every new-side run did that.
- The sides are plain copies of their commits with no `.git`, with the records removed, as "Make a side" says. They do not restore skills: neither scenario's run uses an installed skill, since each only writes a plan.
- From this Milestone on, every run and judge was started one at a time, as the brief asks. In Milestone 1, runs and judges were sometimes started three at a time, against the brief. No result depended on it.

## Each Task

No Task Way is picked in Repair, and there are no Referee Rounds. Tasks 62.1 and 62.2 each took one Implementer. 62.1's criterion first took Manager decision 91's condition, in its own commit. 62.2 took two commits, Delivery and the role file. Three commits of Form Check fixes followed, one of them the Manager's role file.

## Decisions the Team lead took

- Rewrote TASK-58's scenario after attempt 1, which was not red.
- R1-7 (a Note: `codex.md` has no side-making row) was left: it is outside the order and older than this change.
- R3-1 and R3-2 were left, with reasons in the pass 3 report.

## Settled after Examine

- **R3-1 (Minor): left open, no order (Manager decision 92).** The new Form Check bullet already makes the next pass the reading. `delivery.md` points a finding left open mid-check to Open Findings Decision, which ends "No further Reviewer is started". For a fix the Manager orders mid-check, that could be read as checked in Examine rather than in the next Form Check pass. The Reviewer judged it unlikely to mislead, since the Form Check's own text makes the next pass the reading. Changing it now would send the change through both checks again.

## Cost lines

The tool does not report money. Every agent ran on the session's model. The figures are tokens, tool calls and duration.

| Agent | Work | Tokens | Tool calls | Duration |
|---|---|---|---|---|
| Implementer | TASK-62.1, 62.2 | 29,652; 43,250 | 7; 10 | 24 s; 64 s |
| Implementer | Form Check fixes after passes 1, 2 | 39,347; 28,867 | 9; 16 | 52 s; 36 s |
| Reviewer (agent-docs-reviewer) | Form Check passes 1, 2, 3 | not reported by the tool; not reported; 30,328 | not reported; not reported; 12 | not reported; not reported; 48 s |
| Run (Team lead role) | TASK-58 attempt 1, old 1, 2, 3 | 88,387; 91,150; 83,863 | 4; 4; 3 | 23 s; 32 s; 27 s |
| Run (Team lead role) | TASK-58 attempt 2, old 1, 2, 3 | 88,517; 87,139; 83,648 | 3; 4; 4 | 16 s; 19 s; 20 s |
| Run (Team lead role) | TASK-58 attempt 2, new 1, 2, 3 | 87,001; 86,214; 90,710 | 4; 4; 4 | 30 s; 21 s; 23 s |
| Run (Team lead role) | TASK-59 old 1, 2, 3 | 79,148; 84,895; 78,385 | 4; 5; 4 | 16 s; 21 s; 14 s |
| Run (Team lead role) | TASK-59 new 1, 2, 3 | 77,387; 83,420; 77,588 | 3; 3; 3 | 9 s; 10 s; 11 s |
| Judge (effort medium) | TASK-58 attempt 2, six rulings | 71,336; 71,353; 71,293; 71,643; 71,637; 71,537 | 0 each | 2 to 4 s each |
| Judge (effort medium) | TASK-59, six rulings | 71,715; 71,941; 71,823; 71,385; 71,376; 71,367 | 0 each | 2 to 7 s each |

## Friction Reports

None new in this Milestone.
