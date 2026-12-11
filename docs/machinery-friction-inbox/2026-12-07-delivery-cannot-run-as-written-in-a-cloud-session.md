# Delivery cannot run as the mechanics file says in a Claude Code cloud session

- **State:** Closed, fixed by Repair Milestone 1 of the first Pit Stop (TASK-42, PR #79): its Behaviour Check proved the change
- **Written by:** Manager, Brief of Milestone 1 of batch v1-shared-service, 2026-12-07
- **Seen again:** 2026-12-08, Manager, Inbox Reading of the Pit Stop after Milestone 1. The report on the message channel between sessions (2026-12-06) is closed as a duplicate of this one: the channel works by `send_message`, used in both directions all through Milestone 1, and claude-code.md still lists it as not verified.
- **Ratings (Pit Stop after Milestone 1):** Impact Major, Complexity Medium, Risk High. Skips: 0
- **Triage Card (Pit Stop after Milestone 1):** card 10 of 18; the Manager recommends Fix Now

## What happened

Before Milestone Briefing the Manager tried, in its cloud session, what [claude-code.md](../project/claude-code.md) says for Delivery. Three things did not work:

- **A Team lead started with the Agent tool cannot start agents.** A probe agent of type `team-lead` listed its tools: Bash, the file tools and the session tools, but no Agent tool, loaded or deferred. So it could start no Engineer, Referee, Reviewer or Scout. `isolation: "worktree"` was not tried.
- **The Engineers' profiles have no shell.** `implementer`, `tester`, `referee`, `edge-case-tester` and `polisher` list `PowerShell` among their tools, which does not exist on Linux. A probe agent of type `implementer` had Read, Grep, Glob, Edit and Write and nothing that runs a command. `reviewer` lists `PowerShell, Bash` and works.
- **`SendMessage` with `to: "main"`** is how a Team lead reaches the Manager in that file. Between two cloud sessions the tool that works is `send_message` of the Claude Code Remote tools, by session ID (see the report of 2026-12-06 on the message channel).

The Manager's way round it, which changes no Machinery file (decision 29 of the batch's decision log): the Team lead is a session of its own, started with the tool that starts a session on the Batch Branch, so it has the Agent tool; it starts each Engineer as a `general-purpose` agent whose brief has it read and follow its profile file, with Bash in place of PowerShell; and the two reach each other with `send_message`. The Team lead's brief says so.

## What it cost

An hour of the Manager's session to find, test and write round. What it will cost in Delivery is not known yet: an Engineer that follows its profile by instruction is not held to the profile's tool list, model and effort by the tool.

## What would have prevented it

The profiles listing Bash beside PowerShell, as `reviewer.md` does, and `claude-code.md` saying how each row runs in a cloud session: the Team lead as a session, the message tool, and that a session's agent profiles are the ones of the branch it was started on.
