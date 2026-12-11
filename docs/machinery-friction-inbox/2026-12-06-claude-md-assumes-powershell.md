# CLAUDE.md says to use PowerShell, but a cloud session has only Bash

- **State:** Closed, fixed by Repair Milestone 1 of the first Pit Stop (TASK-42, PR #79): its Behaviour Check proved the change
- **Written by:** Manager, from the Product Analyst's report, Planning of batch v1-shared-service, 2026-12-06
- **Ratings (Pit Stop after Milestone 1):** Impact Minor, Complexity Small, Risk Medium. Skips: 0
- **Triage Card (Pit Stop after Milestone 1):** card 17 of 18; the Manager recommends Fix Now

## What happened

[CLAUDE.md](../../CLAUDE.md) says "Use the PowerShell tool for commands. The Bash tool fails on this machine's fnm profile hook." A Claude Code cloud session runs on Linux with the Bash tool only, and has no fnm hook. The skills-refresh commands there are PowerShell too.

## What it cost

Each cloud session has to notice that the instruction does not apply and work out the Bash equivalents itself.

## What would have prevented it

CLAUDE.md scoping the PowerShell rule to the owner's Windows machine, and giving the Bash form for a cloud session.
