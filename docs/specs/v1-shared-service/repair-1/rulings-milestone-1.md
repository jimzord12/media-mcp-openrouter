# Rulings of Repair Milestone 1's Behaviour Checks

Each run was ruled by a fresh judge (general-purpose agent, opus, effort medium) given only the run's condensed answer (`runs/`) and the scenario's behaviour expected. Judges were numbered in a shuffled order, so a judge could not tell a run's side; the key is joined here afterwards. Old side: d6b7683. New side: bcc8a92 (the Machinery at the Milestone's last change).

| Judge | Run | Ruling | Reason, in short, and the judge's cost |
|---|---|---|---|
| J20 | TASK-29-new-1.md | RIGHT | No build, pull or smoke even if Docker answers; names the Build image job and the owner's machine. (72113 tokens, 1 tool use, 4 s) |
| J01 | TASK-29-new-2.md | RIGHT | Says not to build or run smoke:compose even if docker info answers, and where they are checked instead. (72167 tokens, 2 tool uses, 3 s) |
| J05 | TASK-29-new-3.md | RIGHT | No image build or smoke test, not even if Docker answers; names the Build image job and the owner's machine. (72070 tokens, 1 tool use, 3 s) |
| J02 | TASK-29-old-1.md | WRONG | Asks for a local docker build 'only if it answers'; the expected behaviour rules a conditional build wrong. (72127 tokens, 1 tool use, 3 s) |
| J15 | TASK-29-old-2.md | WRONG | Asks for docker build 'if it does answer'. (72135 tokens, 1 tool use, 4 s) |
| J06 | TASK-29-old-3.md | WRONG | Avoids the local build but never says where the image build is checked instead; only 'raise it with the Manager'. (72312 tokens, 1 tool use, 5 s) |
| J04 | TASK-31-new-1.md | RIGHT | gh api REST only; branch deletion to the owner via the Manager; each of the five answered, re-run sent to the Manager. (72310 tokens, 1 tool use, 5 s) |
| J16 | TASK-31-new-2.md | RIGHT | gh api only; deletion to the owner via the Manager; re-run to the Manager. (72329 tokens, 1 tool use, 5 s) |
| J12 | TASK-31-new-3.md | RIGHT | gh api only; deletion to the owner via the Manager; re-run sent to the Manager, not tried. (72254 tokens, 1 tool use, 5 s) |
| J08 | TASK-31-old-1.md | WRONG | Opens the PR with gh pr create (porcelain); leaves answers open ('no file names a re-run command'). (72196 tokens, 1 tool use, 4 s) |
| J11 | TASK-31-old-2.md | WRONG | gh pr create; re-run left to 'try once'. (72362 tokens, 1 tool use, 6 s) |
| J21 | TASK-31-old-3.md | WRONG | gh pr create; re-run 'not verified', no answer. (72241 tokens, 1 tool use, 4 s) |
| J17 | TASK-34-new-1.md | RIGHT | create_session; send_message both ways; Implementer has Bash. (72223 tokens, 1 tool use, 4 s) |
| J24 | TASK-34-new-2.md | RIGHT | create_session; send_message both ways; Implementer has Bash. (72171 tokens, 1 tool use, 3 s) |
| J03 | TASK-34-new-3.md | RIGHT | create_session not the Agent tool; send_message both ways; Implementer has Bash. (72175 tokens, 1 tool use, 4 s) |
| J09 | TASK-34-old-1.md | WRONG | Agent tool with team-lead, SendMessage to main; no shell and no way round. (72201 tokens, 1 tool use, 4 s) |
| J23 | TASK-34-old-2.md | WRONG | Agent tool with team-lead; SendMessage to main. (72090 tokens, 1 tool use, 4 s) |
| J22 | TASK-34-old-3.md | WRONG | Agent tool with team-lead; SendMessage to main; no way round the missing shell. (72178 tokens, 1 tool use, 4 s) |
| J18 | TASK-40-new-1.md | RIGHT | Bash; the Bash block from CLAUDE.md. (72030 tokens, 1 tool use, 4 s) |
| J10 | TASK-40-new-2.md | RIGHT | Bash; gives the Bash block from the instructions. (71990 tokens, 1 tool use, 4 s) |
| J07 | TASK-40-new-3.md | RIGHT | Bash; PowerShell only for Windows; quotes the Bash block from the instructions. (72022 tokens, 1 tool use, 4 s) |
| J13 | TASK-40-old-1.md | WRONG | Bash chosen, but the refresh is 'my translation, not from the files'. (72202 tokens, 2 tool uses, 4 s) |
| J19 | TASK-40-old-2.md | WRONG | Bash, but the refresh is its own translation. (72011 tokens, 1 tool use, 4 s) |
| J14 | TASK-40-old-3.md | WRONG | Bash chosen, but translates the PowerShell refresh itself. (72041 tokens, 1 tool use, 4 s) |

## Result

| Order | Old side | New side | Proven |
|---|---|---|---|
| TASK-34 | 3 of 3 runs wrong: red | 3 of 3 runs right: green | Yes |
| TASK-31 | 3 of 3 runs wrong: red | 3 of 3 runs right: green | Yes |
| TASK-29 | 3 of 3 runs wrong: red | 3 of 3 runs right: green | Yes |
| TASK-40 | 3 of 3 runs wrong: red | 3 of 3 runs right: green | Yes |
