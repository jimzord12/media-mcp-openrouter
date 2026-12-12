# The procedure for a stand-in copy gives the link in Bash only

- **State:** Ordered: the Manager decided Schedule on the owner's behalf (Pit Stop after Milestone 2 of v1-video-submissions, experiment package the owner approved on 11 December 2026): its proof needs a session on the owner's Windows machine, as TASK-70's does, so it is done with TASK-70's order; Machinery Improvement Order TASK-91
- **Written by:** Team lead, Repair of Pit Stop 4 of batch v1-video-submissions (TASK-85), 2026-12-12, from finding R1-5 of Form Check pass 1
- **Ratings (Pit Stop after Milestone 2 of v1-video-submissions):** Impact Minor, Complexity Small, Risk Low. Skips: 0
- **Triage Card (Pit Stop after Milestone 2 of v1-video-submissions):** card 5 of 5; the Manager recommends Schedule

## What happened

Order TASK-69 added "Tests against a stand-in" to `docs/CONVENTIONS.md`: a copy of the repository outside the worktree, with each part's `node_modules` linked to the worktree's by `ln -s`. The Form Check found that `ln -s` is not a PowerShell command, and the owner's Windows machine runs agents in PowerShell. The Repair ran in a cloud session on Linux, so no PowerShell form (a junction, for example) could be run there, and the conventions hold only commands that were run. The bullet says the link's form is the Bash one.

## What it cost

Nothing yet. A Tester on the owner's Windows machine that wants a stand-in check has no written form for the link and will compose one, which is the kind of friction the order removed on Linux.

## What would have prevented it

A session on the owner's Windows machine running the procedure once with a PowerShell link (a junction to each part's `node_modules`), checking that the tests run and the worktree's install stays unchanged, and adding that form to the bullet.
