# Form Check of Repair Milestone 1, pass 1: the report and its dispositions

Verdict: FINDINGS. 1 Blocking, 6 Material, 6 Minor, 2 Notes. Reviewed commit 47b9b4b. Agent: agent-docs-reviewer, opus, effort high, 91,790 tokens, 42 tool calls, 239 s, money not reported.

| Finding | Severity | In short | Disposition |
|---|---|---|---|
| R1-1 | Blocking | A Team lead started with `create_session` does not get the `team-lead` profile's instructions, model or effort | Taken: the prompt has the session read and follow the profile; `create_session` gets the profile's model and effort; Limits say a session is not held to a profile's tools |
| R1-2 | Material | Reports (READY, CLEANED UP) have no row: an Agent call's return value does not exist between sessions | Taken: the Team lead sends each report with `send_message` |
| R1-3 | Material | Remote branch deletion given to the Team lead's Cleanup; the factory gives it to the Manager in Pull Request Merge (and Release deletes the Batch Branch) | Taken: the row moves to Pull Request Merge and Release, onto the refused list |
| R1-4 | Material | The network paragraph sets a procedure no order asked for, and differs from the `curl` line | Taken: reduced to the fact that the network is limited to named hosts, pointing at the `curl` line |
| R1-5 | Material | `docs/HANDOFF.md` still says to use PowerShell, not Bash | Taken: scoped to the owner's Windows machine |
| R1-6 | Material | No standing rule makes a profile that runs commands list Bash | Taken: one bullet in CONVENTIONS "Agent profiles" |
| R1-7 | Material | The Docker check's cloud exception is not reachable from CONVENTIONS, and the environment subsection says all the checks still run | Taken |
| R1-8 | Minor | The refused `--force-with-lease` push is not mentioned | Taken: one clause on what to do instead |
| R1-9 | Minor | `team-lead.md` says `gh pr create`, refused in a cloud session | Taken: the cloud section gives the `gh api` form |
| R1-10 | Minor | Where an untried step goes is said twice | Taken |
| R1-11 | Minor | "Not yet verified" lacks the new unverified items | Taken |
| R1-12 | Minor | The file's scope line no longer fits | Taken |
| R1-13 | Minor | No image check before the merge of a Dockerfile change | Taken |
| Note 1 | Note | Setup script "changed in the app" vs. proposed with environment tools | Taken: both named |
| Note 2 | Note | "Messages are delivered between steps" not shown for `send_message` | Not taken: a message arrives as a notification between turns, which the Limits line already says in other words |
