# A cloud session's GitHub access is narrower than Delivery and Release need

- **State:** Closed, fixed by Repair Milestone 1 of the first Pit Stop (TASK-42, PR #79): its Behaviour Check proved the change
- **Written by:** Manager, Brief of Milestone 1 of batch v1-shared-service, 2026-12-07
- **Ratings (Pit Stop after Milestone 1):** Impact Major, Complexity Small, Risk Medium. Skips: 0
- **Triage Card (Pit Stop after Milestone 1):** card 6 of 18; the Manager recommends Fix Now

## What happened

In the Manager's cloud session, GitHub is reached through a proxy. It allowed reads, branch pushes, pull requests and their merges, and reading workflow runs. It refused: deleting a remote branch (by `git push --delete` and by the API), the secrets path under `actions/`, and a path under `git/` that it could not make canonical. `gh pr` and the other porcelain commands are refused; only `gh api` works.

Milestone 1's experiment (P14), and later the Release Engineer's work, need tag pushes, a `workflow_dispatch`, re-runs, reads of rulesets and Environments, and deletions, all with the owner's identity. Which of those a cloud session can do was not known at Briefing. The Team lead tries each and lists what is refused; the Manager takes the rest to the owner or to a session on the owner's machine.

## What it cost

Nothing yet. It may put steps of P14, or the Release itself, on the owner's machine.

## What would have prevented it

A line in `claude-code.md` saying what a cloud session can and cannot do on GitHub, found once and written down, and which roles therefore run on the owner's machine.
