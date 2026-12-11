# A cloud session's auto mode refuses ordinary commands

- **State:** Closed, fixed (Pit Stop after Milestone 2): Proven by Observation. The repository setting deletes head branches on merge, and GitHub deleted `task-24-deploy-script` when #82 merged; no report shows the friction again
- **Written by:** Manager, from its own session and the Solutions Architect's report, Planning of batch v1-shared-service, 2026-12-07
- **Ratings (Pit Stop after Milestone 1):** Impact Minor, Complexity Small, Risk Low. Skips: 0
- **Triage Card (Pit Stop after Milestone 1):** card 15 of 18; the Manager recommends Fix Now

## What happened

Besides the merges in [the report of 6 December](2026-12-06-session-safety-check-refuses-pre-approved-records-merge.md), which the permission rule of PR #61 solved, the auto mode safety check of a Claude Code cloud session refused:

- a `curl` to Northflank's documentation from Bash, in the Solutions Architect's session. It read the docs through a web-fetch agent instead.
- `git push --force-with-lease` of the Manager's own working branch after its pull request was squash-merged, twice. The Manager merged the remote branch in and pushed without force.
- deleting a merged branch: `git push --delete` failed, and the GitHub API path for it is not open to the session. Merged records branches stay on the remote.

## What it cost

A detour each time, and leftover branches on the remote.

## What would have prevented it

Permission rules in `.claude/settings.json` for the commands the decision rights pre-approve, and the repository setting that deletes a head branch when its pull request merges.
