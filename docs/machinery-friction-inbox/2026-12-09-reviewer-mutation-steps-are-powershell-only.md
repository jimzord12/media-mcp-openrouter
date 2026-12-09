# The Reviewer's mutation steps are written for PowerShell only

- **State:** Open
- **Written by:** Team lead, Repair of the first Pit Stop of batch v1-shared-service (TASK-43), 2026-12-09, from an Implementer's report

## What happened

`.claude/agents/reviewer.md`, "Mutation checks", gives its steps in PowerShell only: the mutation list written with a here-string, the leftover copies found with `Get-ChildItem` and removed with `cmd /c rmdir`. A Reviewer in a Claude Code cloud session has Bash only, and must translate each step itself. The Implementer that brought the profile into the Throwaway files rule noticed it; the change was outside its Assignment.

## What it cost

Nothing seen yet in this Repair. Each cloud Reviewer that runs mutations translates the steps, and the removal of leftover copies is a step where a wrong translation deletes the wrong thing.

## What would have prevented it

The Reviewer's mutation and leftover-copy steps in both forms, PowerShell for the owner's Windows machine and Bash for Linux, as `CLAUDE.md` now gives its skills copy.
