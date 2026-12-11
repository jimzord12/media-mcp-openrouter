# The Team lead profile names a model that is not the one Team leads run on

- **State:** Closed, solved (Pit Stop after Milestone 1 of v1-video-submissions, 2026-12-11): on 11 December 2026 the Manager started the Milestone 1 Team lead of batch v1-video-submissions (TASK-65) with `create_session` and the model `fable`, and the session ran, its last served model a Fable model. So a Manager that copies the profile's `fable` no longer starts a session that fails
- **Written by:** Team lead, Repair of the first Pit Stop of batch v1-shared-service (TASK-43), 2026-12-09, from a Behaviour Check run's report and the Manager's answer
- **Ratings (Pit Stop after Milestone 2):** Impact Minor, Complexity Small, Risk Low. Skips: 0
- **Left to wait (Pit Stop after Milestone 2):** by the Manager, below the Pit Stop Triage Card Limit of 5. Not a Skip

## What happened

`.claude/agents/team-lead.md` says `model: fable`. The mechanics file now tells the Manager to start a cloud Team lead with `create_session` and the profile's model and effort. But the Team leads of this batch run on `opus`: the owner switched the Milestone 1 Team lead from Fable to Opus, and the Manager starts Team leads with `opus`. `create_session` documents its model as a family name (opus, sonnet, haiku) or an exact model ID, so a Manager that copies `fable` from the profile may start a session that fails at its first turn. A run of TASK-34's Behaviour Check flagged it.

## What it cost

Nothing yet: the Manager knew the practice. A Manager that follows the file as written would meet it.

## What would have prevented it

The profile naming the model Team leads actually run on, in a form `create_session` takes, or the mechanics saying which form of the model `create_session` is given.
