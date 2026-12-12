# The Team lead's own scratch notes are not covered by the Throwaway files rule

- **State:** Closed, fixed (Proven by Observation): no Friction Report from Milestone 2 of v1-video-submissions (TASK-66) shows the friction came back; settled in Inbox Reading of the Pit Stop after that Milestone, 12 December 2026. Before that: Watching: Machinery Improvement Order TASK-75 is done, in Repair Milestone 2 of Pit Stop 4 (TASK-85, pull request #114), Proven by Observation; the next Pit Stop's Inbox Reading settles it. Before that: Ordered: the Manager decided Fix Now on the owner's behalf (Pit Stop after Milestone 1 of v1-video-submissions, experiment package the owner approved on 11 December 2026); Machinery Improvement Order TASK-75
- **Written by:** Team lead, Repair of the first Pit Stop of batch v1-shared-service (TASK-43), 2026-12-09, from the Form Check's pass 3 (R3-4)
- **Ratings (Pit Stop after Milestone 2):** Impact Minor, Complexity Small, Risk Low. Skips: 0
- **Left to wait (Pit Stop after Milestone 2):** by the Manager, below the Pit Stop Triage Card Limit of 5. Not a Skip
- **Triage Card (Pit Stop after Milestone 1 of v1-video-submissions):** card 8 of 16; the Manager recommends Fix Now

## What happened

The Friction Report on blind Engineers sharing a scratch folder saw the Team lead's own notes in the scratch folder's root, beside the Engineers' throwaway files. The Throwaway files rule in `docs/CONVENTIONS.md` that Repair Milestone 2 wrote speaks of "an agent" and is copied into the six Engineer, Referee and Reviewer profiles, but `.claude/agents/team-lead.md` does not say where the Team lead keeps its own scratch files. In this Repair the Team lead moved its own files out of the scratch folder by hand, so that the runs of TASK-26's Behaviour Check would not meet them.

## What it cost

Nothing seen. An agent following the rule may meet the Team lead's files in the root and leave them alone; one that does not could read the Team lead's notes, which can hold a brief's context or an expected behaviour.

## What would have prevented it

`team-lead.md` saying the Team lead keeps its own scratch files in a folder of its own too, and never anything a run or a blind Engineer must not see in the shared scratch folder.
