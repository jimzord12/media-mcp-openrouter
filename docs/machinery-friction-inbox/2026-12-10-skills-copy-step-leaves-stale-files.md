# The skills copy step leaves files a skill change removed

- **State:** Closed, fixed (Proven by Observation): no Friction Report from Milestone 3 of v1-video-submissions (TASK-67) shows the friction came back; settled in Inbox Reading of the Pit Stop after that Milestone, 22 December 2026. Before that: Watching: Machinery Improvement Order TASK-83 is done for the Bash form, in Repair Milestone 3 of Pit Stop 5 (TASK-94, pull request #121), Proven by Observation: the Team lead ran the new form in a scratch copy of the repository, and a removed file and a removed folder went while nothing else changed. The PowerShell form still merges, and has its own report, `2026-12-12-powershell-skills-copy-step-still-merges.md`; the next Pit Stop's Inbox Reading settles this one. Before that: Ordered: the Manager decided Schedule on the owner's behalf (Pit Stop after Milestone 1 of v1-video-submissions, experiment package the owner approved on 11 December 2026): Risk High, because every agent loads the skills, so it is done when no Milestone is waiting on it; Machinery Improvement Order TASK-83
- **Written by:** Team lead, Repair Milestone 4 of the second Pit Stop of batch v1-shared-service (TASK-53), 2026-12-10, from Form Check note R5-6
- **Ratings (Pit Stop after Milestone 1 of v1-video-submissions):** Impact Minor, Complexity Small, Risk High. Skips: 0
- **Triage Card (Pit Stop after Milestone 1 of v1-video-submissions):** card 16 of 16; the Manager recommends Schedule

## What happened

`CLAUDE.md` refreshes Claude Code's copy of the skills with `cp -r .agents/skills/. .claude/skills/` on Linux and `Copy-Item .agents/skills/* .claude/skills -Recurse -Force` on Windows. Both merge into the copy and remove nothing. A skill change that deletes or renames a file leaves the old file in `.claude/skills/`, where Claude Code still loads it.

Repair Milestone 4 met it while writing how a Behaviour Check's new side is run: the runs load the session checkout's `.claude/skills/`, so a stale file would reach them. Its fix covers only that case (`docs/project/claude-code.md`, "Run a side of a Behaviour Check": the Team lead removes the skill's folder from `.claude/skills/` first). Every other refresh, in any session, can still leave a removed file behind.

## What it cost

Nothing yet: no skill change has deleted or renamed a file. One Form Check finding (R4-4) and one note (R5-6).

## What would have prevented it

The copy step in `CLAUDE.md` replacing the copy instead of merging into it, for example removing `.claude/skills/` (or each skill's folder in it) before the copy.
