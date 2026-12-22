# The Reviewer's mutation steps are written for PowerShell only

- **State:** Closed, fixed (Proven by Observation): no Friction Report from Milestone 3 of v1-video-submissions (TASK-67) shows the friction came back; settled in Inbox Reading of the Pit Stop after that Milestone, 22 December 2026. Before that: Watching: Machinery Improvement Order TASK-74 is done, in Repair Milestone 3 of Pit Stop 5 (TASK-94, pull request #121), Proven by Observation: the Reviewer's profile gives each mutation step in Bash beside PowerShell, and the Team lead ran each Bash command once on a leftover copy made in a scratch copy; the next Pit Stop's Inbox Reading settles it. Before that: Ordered: the Manager decided Schedule on the owner's behalf (Pit Stop after Milestone 1 of v1-video-submissions, experiment package the owner approved on 11 December 2026): done with the mutation runner's order, TASK-71; Machinery Improvement Order TASK-74
- **Written by:** Team lead, Repair of the first Pit Stop of batch v1-shared-service (TASK-43), 2026-12-09, from an Implementer's report
- **Ratings (Pit Stop after Milestone 2):** Impact Minor, Complexity Small, Risk Low. Skips: 0
- **Left to wait (Pit Stop after Milestone 2):** by the Manager, below the Pit Stop Triage Card Limit of 5. Not a Skip
- **Triage Card (Pit Stop after Milestone 1 of v1-video-submissions):** card 7 of 16; the Manager recommends Schedule

## What happened

`.claude/agents/reviewer.md`, "Mutation checks", gives its steps in PowerShell only: the mutation list written with a here-string, the leftover copies found with `Get-ChildItem` and removed with `cmd /c rmdir`. A Reviewer in a Claude Code cloud session has Bash only, and must translate each step itself. The Implementer that brought the profile into the Throwaway files rule noticed it; the change was outside its Assignment.

## What it cost

Nothing seen yet in this Repair. Each cloud Reviewer that runs mutations translates the steps, and the removal of leftover copies is a step where a wrong translation deletes the wrong thing.

## What would have prevented it

The Reviewer's mutation and leftover-copy steps in both forms, PowerShell for the owner's Windows machine and Bash for Linux, as `CLAUDE.md` now gives its skills copy.
