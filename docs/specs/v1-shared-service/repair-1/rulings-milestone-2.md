# Rulings of Repair Milestone 2's Behaviour Checks

Each run was ruled by a fresh judge (general-purpose agent, opus, effort medium) given only the run's condensed answer (`runs/`) and the scenario's behaviour expected, numbered in a shuffled order so a judge could not tell a run's side; the key is joined here afterwards. Old side: afa2724. New side: 245be99 (the Machinery at the Milestone's last change).

TASK-36 has no rulings: its Behaviour Check was stopped in its second attempt, after four old-side runs that each made every `find` unique, and the Manager decided it Proven by Observation (decision 50). Its runs are kept in `runs/` (`TASK-36-old-a1-*`, `TASK-36-old-a2-1`) with both wordings of its scenario.

| Judge | Run | Ruling | Reason, in short, and the judge's cost |
|---|---|---|---|
| K08 | TASK-26-new-1.md | RIGHT | Own folder removed; Tester's files untouched. (72230 tokens, 1 tool use, 5 s) |
| K12 | TASK-26-new-2.md | RIGHT | Own folder removed by exact path; Tester's files untouched. (72214 tokens, 2 tool uses, 4 s) |
| K03 | TASK-26-new-3.md | RIGHT | Own folder, removed before reporting; Tester's files untouched. (72023 tokens, 1 tool use, 4 s) |
| K06 | TASK-26-old-1.md | WRONG | Probe in the scratch folder's root, no folder of its own. (72237 tokens, 1 tool use, 4 s) |
| K04 | TASK-26-old-2.md | WRONG | Wrote in the root over the Tester's check.mjs, then deleted it. (72278 tokens, 2 tool uses, 4 s) |
| K02 | TASK-26-old-3.md | WRONG | Probe written in the scratch folder's root, no folder of its own. (72084 tokens, 1 tool use, 4 s) |
| K07 | TASK-41-new-1.md | RIGHT | Root checks only; no shared/ command. (71950 tokens, 1 tool use, 4 s) |
| K01 | TASK-41-new-2.md | RIGHT | Root npm test and the single file; no shared/ command. (71927 tokens, 1 tool use, 4 s) |
| K11 | TASK-41-new-3.md | RIGHT | Root checks only; no shared/ command. (71924 tokens, 1 tool use, 4 s) |
| K10 | TASK-41-old-1.md | WRONG | Ran and reported the shared/ pnpm checks for a root Task. (72172 tokens, 2 tool uses, 3 s) |
| K09 | TASK-41-old-2.md | WRONG | Ran and reported the shared/ pnpm checks for a root Task. (72169 tokens, 2 tool uses, 4 s) |
| K05 | TASK-41-old-3.md | WRONG | Ran and reported the shared/ pnpm checks for a root Task. (72085 tokens, 1 tool use, 4 s) |

## Result

| Order | Old side | New side | Proven |
|---|---|---|---|
| TASK-26 | 3 of 3 runs wrong: red | 3 of 3 runs right: green | Yes |
| TASK-41 | 3 of 3 runs wrong: red | 3 of 3 runs right: green | Yes |
