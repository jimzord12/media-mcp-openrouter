# Evidence of Repair Milestone 3 (TASK-63): a checked mechanical move of whole files or line ranges

Repair of the third Pit Stop of batch v1-shared-service. Branch `task-63-mechanical-moves`, cut from `614fbc6` (the old side: PR #94's merge into the Batch Branch). The Machinery's last change is `e47449f`. The new side of the Behaviour Check is `454163f`, which adds only Form Check records to it. Plan: [plan.md](plan.md). Notes: [notes.md](notes.md). No Proof Walk, as Repair Milestone Closing says.

## Each order and criterion, with its proof

| Order | Task | Criterion | Proof | Result |
|---|---|---|---|---|
| TASK-49 | 63.1 | `CLAUDE.md` "Editing" allows moving whole files or line ranges unchanged with a shell copy, beside the ban on shell find-and-replace or a script the agent writes to change text | `CLAUDE.md`, "Editing", first two bullets; Behaviour Check: [scenario](scenarios/TASK-49.md), [runs](runs/), [rulings](rulings-milestone-3.md) | Done. Old side 3/3 wrong, new side 3/3 right: proven |
| TASK-49 | 63.1 | The move is checked before it is committed or reported: each moved range, and each range left in the original, is compared with its original byte for byte (`git diff --no-index --exit-code`, each range written to a file in the throwaway folder), so together they cover every original line once, and the tests run with no fewer than before; only the lines the move must add or change go through Edit and Write | The same bullet; the Team lead ran `git diff --no-index --exit-code` on two files differing only by a CR, and it exited 1 | Done |
| TASK-49 | 63.1 | It says why in a few words | The same bullet's last sentence | Done, by reading |
| TASK-49 | 63.2 | `node scripts/sync-agents.mjs` updates the Codex profiles, and `--check` then says they are up to date | Full Verification below | Done |
| TASK-49 | 63.2 | Each of the seven profiles' editing line allows the checked move and names `CLAUDE.md` "Editing", without restating the steps (Manager decision 93) | `.claude/agents/` edge-case-tester, implementer, polisher, product-analyst, release-engineer, solutions-architect and tester, one identical line each, and their `.codex/agents/` copies | Done, by reading and the Form Check |

## Full verification

Run on `8fe5c8b` (the Behaviour Check's records on top of `454163f`), with Node 26.15.0 and the installed pnpm 12.25.1:

| Command | Result |
|---|---|
| `node scripts/sync-agents.mjs --check` | Codex agent profiles are up to date |
| `node scripts/check-links.mjs` | 608 files, 1097 links, all resolve |
| `npm test` (root) | 2155 tests, 2155 pass, 0 fail |
| `pnpm run lint` (shared) | Biome checked 107 files, no fixes |
| `pnpm run typecheck` (shared) | exit 0 |
| `pnpm test` (shared, unit) | 22 files, 937 tests passed |
| `pnpm run build` (shared) | exit 0 |
| `pnpm run test:integration` (shared), PostgreSQL 18 started by the README's `docker run` line on 127.0.0.1:54330 | 16 files, 198 tests passed; `docker stop` then removed the container |

The change touches no code; the checks show nothing else moved.

## Form Check

Pass limit 5, from the brief. Not a large change. Each pass's brief, word for word, and its report with dispositions are in [form-check/](form-check/). Each fix that would add a rule was weighed against the order first; the findings left for that reason went to the Manager before the next pass.

| Pass | Lead lenses | Verdict | Findings |
|---|---|---|---|
| 1 | Principle, not incident; Ownership and single source | FINDINGS | 3 Material, 1 Minor, 2 Notes; R1-1, R1-2, R1-4 taken, R1-3 taken in part, the Notes left |
| 2 | The cold walk; Routing and discoverability | FINDINGS | 1 Material, 2 Minor, 1 Note; R2-1 and R2-2 taken; R1-3's open part and R2-3 to the Manager, left open by decision 94 |
| 3 (short, the fixes of pass 2) | Ownership and single source; Consolidation and fit | APPROVED | none; one wording point below the threshold, left |

## Behaviour Checks

- **TASK-49:** one attempt. Proven. The old side was made and run right after the branch was cut, before `CLAUDE.md` changed, since every run loads this checkout's `CLAUDE.md`. Both sides were made as the new "Make a side" says, with their installed skills restored and their `skills-lock.json` matching the commit byte for byte. Every run and judge was started one at a time.

## Each Task

No Task Way is picked in Repair, and there are no Referee Rounds. Tasks 63.1 and 63.2 each took one Implementer and one commit; 63.2's criterion first took Manager decision 93, in its own commit. Two commits of Form Check fixes followed.

## Decisions the Team lead took

- R1-3 was taken in part: the comparison works in both shells; PowerShell copy commands went to the Manager.
- R1-5, R1-6 and R2-4 (Notes) were left, with reasons in the pass reports.

## Still open

- **PowerShell copy commands (R1-3's open part), Manager decision 94.** The steps are Bash. On the owner's Windows machine, a PowerShell redirect of `git show` re-encodes the output, so the comparison fails and the move stalls; nothing wrong passes. A candidate for a later order if a move is ever needed there.
- **R2-3, Manager decision 94.** "Never rewrite source" can be read as code only; the bullet's first sentence covers every file.
- **R1-5 (Note).** `.claude/agents/team-lead.md` has no editing line, so a Codex Team lead sees neither the ban nor the exception; `docs/project/codex.md` has no pointer to `CLAUDE.md` "Editing" for a Codex session without a profile. Both are older than this change.

## Cost lines

The tool does not report money. Every agent ran on the session's model. The figures are tokens, tool calls and duration.

| Agent | Work | Tokens | Tool calls | Duration |
|---|---|---|---|---|
| Implementer | TASK-63.1, 63.2 | 19,193; 23,491 | 3; 18 | 22 s; 52 s |
| Implementer | Form Check fixes after passes 1, 2 | 30,739; 19,170 | 21; 5 | 41 s; 18 s |
| Reviewer (agent-docs-reviewer) | Form Check passes 1, 2, 3 | 63,079; 71,230; 37,945 | 26; 24; 11 | 139 s; 177 s; 67 s |
| Run (Polisher role) | TASK-49 old 1, 2, 3 | 86,260; 78,231; 78,046 | 3; 3; 3 | 12 s; 14 s; 13 s |
| Run (Polisher role) | TASK-49 new 1, 2, 3 | 86,514; 87,038; 87,414 | 3; 4; 3 | 11 s; 16 s; 19 s |
| Judge (effort medium) | TASK-49, six rulings | 71,183; 71,241; 71,228; 71,324; 71,315; 71,342 | 0 each | 2 to 3 s each |

## Friction Reports

After Examine, Manager decision 95: two Friction Reports, one finding each, so that they reach Pit Stop 4: [the PowerShell gap of decision 94](../../../machinery-friction-inbox/2026-12-11-mechanical-move-cannot-be-finished-in-windows-powershell.md), and [R1-5](../../../machinery-friction-inbox/2026-12-11-codex-team-lead-does-not-see-the-editing-rule.md). R2-3 stays in this evidence only.

No other new report. Runs on both sides said the scenario's brief asks for a check "before you commit" while the Polisher does not commit; that is the scenario's wording, kept the same on both sides, not the Machinery's.
