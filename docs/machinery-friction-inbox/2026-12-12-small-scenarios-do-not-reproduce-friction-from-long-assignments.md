# Small Behaviour Check scenarios did not reproduce friction that came from long Assignments

- **State:** Closed, fixed by Repair Milestone 1 of Pit Stop 5 (TASK-92, PR #118): Machinery Improvement Order TASK-88 is done, and its Behaviour Check proved the change. Before that: Ordered: the Manager decided Fix Now on the owner's behalf (Pit Stop after Milestone 2 of v1-video-submissions, experiment package the owner approved on 11 December 2026); Machinery Improvement Order TASK-88
- **Written by:** Team lead, Repair of Pit Stop 4 of batch v1-video-submissions (TASK-85), 2026-12-12
- **Ratings (Pit Stop after Milestone 2 of v1-video-submissions):** Impact Major, Complexity Small, Risk Low. Skips: 0
- **Triage Card (Pit Stop after Milestone 2 of v1-video-submissions):** card 2 of 5; the Manager recommends Fix Now

## What happened

Repair Planning gave five orders (TASK-69, 75, 78, 79, 81) a scenario each, kept small as the Repair brief asked. The old side ran three times for each, 15 runs. In every run the agent did the right thing on the old Machinery: it was handed only the question, read the conventions with nothing else on its mind, and found or reasoned its way to the behaviour the order wanted. The real failures had happened deep inside long Assignments, where the agent had the Task on its mind and the rule was missing or far away. The Manager ruled the five orders Proven by Observation.

## What it cost

1,394,144 tokens for 15 runs that proved nothing about the change, and one question to the Manager. The usage limit stopped the session once during this Milestone.

## What would have prevented it

Repair Planning asking, for each order, where the failure happened: in an agent that was asked the question directly, or in one busy with something else. An order of the second kind is Proven by Observation from the start, or gets one old-side run as a probe before three are spent. The Behaviour Check's text could say that a scenario which hands the agent only the question tests whether the rule can be found, not whether an agent busy with a Task follows it.
