# The mutation runner's header tells its reader to write the list with a PowerShell here-string only

- **State:** Open
- **Written by:** Team lead, Repair Milestone 3 of Pit Stop 5 of batch v1-video-submissions (TASK-94), 2026-12-12, at the Manager's word in Examine
- **Ratings (Pit Stop after Milestone 3 of v1-video-submissions):** Impact Minor, Complexity Small, Risk Low. Skips: 0
- **Left to wait (Pit Stop after Milestone 3 of v1-video-submissions):** by the Manager, below the Pit Stop Triage Card Limit of 5. Not a Skip

## What happened

Order TASK-74 gave the Reviewer's mutation steps in Bash beside PowerShell, in `.claude/agents/reviewer.md` "Mutation checks". The header of `shared/scripts/mutate.mjs`, line 5, which that profile points at for the list's format, still says to write the list from a PowerShell single-quoted here-string and names no Bash form. The file is code, and Repair Milestone 3 was a Machinery Milestone that changed no code, so the line stayed. Form Check passes 1 and 3 of that Milestone both named it.

## What it cost

Nothing yet. The profile gives both forms, and an agent reads the profile first. An agent on Linux that reads only the header is told a form its shell does not have.

## What would have prevented it

The header naming the rule and not one shell's form: the list is written so that the shell expands nothing in it, with the two forms left to the Reviewer's profile, or both named. It is a comment-only change to `shared/scripts/mutate.mjs`, for a Milestone that changes that file.
