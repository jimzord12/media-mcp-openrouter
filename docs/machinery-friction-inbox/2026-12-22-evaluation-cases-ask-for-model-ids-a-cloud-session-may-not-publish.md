# The Evaluation Case asks for model IDs that a cloud session may not publish

- **State:** Open
- **Written by:** Manager of batch v1-video-submissions, Milestone 3 (TASK-67), Pull Request Merge, 22 December 2026
- **Ratings (Pit Stop after Milestone 3 of v1-video-submissions):** Impact Minor, Complexity Small, Risk Low. Skips: 1
- **Triage Card (Pit Stop after Milestone 3 of v1-video-submissions):** card 3 of 5; Skip, decided by the Manager on the owner's behalf (decision 38)

## What happened

Milestone Briefing has the brief give the Manager's model, "which each Task's Evaluation Case records", and the Evaluation Case Template has a row for it and one for the Team lead's. The instructions of a Claude Code cloud session keep a session's model identifier out of every file pushed to a repository. The Manager followed the factory's rule and wrote its model ID in the brief, and the Team lead copied it into seven case files. The Manager saw it at Pull Request Merge. The Team lead had met the same conflict for its own model and written "not reported in the repository".

## What it cost

One more commit on the Milestone's branch and one more CI run before the merge. The case files no longer say which model ran, which a Factory evaluation compares by.

## What would have prevented it

`docs/project/claude-code.md`, "In a cloud session", saying what a brief and a case write for a model there: "not reported", or the profile's model name, which the repository already holds.
