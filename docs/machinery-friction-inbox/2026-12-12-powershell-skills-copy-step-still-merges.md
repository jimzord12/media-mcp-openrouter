# The PowerShell form of the skills copy step still leaves files a skill change removed

- **State:** Open
- **Written by:** Implementer, Repair Milestone 3 of Pit Stop 5 of batch v1-video-submissions (TASK-94, Task TASK-94.2), 2026-12-12
- **Ratings (Pit Stop after Milestone 3 of v1-video-submissions):** Impact Minor, Complexity Small, Risk High. Skips: 0
- **Left to wait (Pit Stop after Milestone 3 of v1-video-submissions):** by the Manager, below the Pit Stop Triage Card Limit of 5. Not a Skip

## What happened

Order TASK-83 made the Bash form of the copy step in `CLAUDE.md` "Skills" replace `.claude/skills/` instead of merging into it, so a file or folder a skill change removed no longer stays in the copy. The PowerShell form, `Copy-Item .agents/skills/* .claude/skills -Recurse -Force`, was not changed and still merges. TASK-83 is Risk High, because every agent loads the skills, so a step that deletes is changed only when it has been proved by running it. The Repair ran in a cloud session on Linux, which cannot run PowerShell, and the Manager ruled on 12 December 2026 that the PowerShell line stays as it is.

## What it cost

Nothing yet: no skill change has deleted or renamed a file. A Claude Code session on the owner's Windows machine that refreshes the copy after such a change keeps loading the removed file, and the two forms of one step now behave differently.

## What would have prevented it

A session on the owner's Windows machine changing the PowerShell form to remove `.claude/skills/` first, and to stop, removing nothing, when the installed skills are not there, then proving it in a scratch copy of the repository as TASK-94.2 proved the Bash form: a removed file and a removed skill folder go, nothing outside `.claude/skills/` changes, and it stops when run from a folder with no installed skills, and in a checkout whose skills were not restored. The row "Run a side of a Behaviour Check" in `docs/project/claude-code.md` has a step only the merging form needs, and changes with it.
