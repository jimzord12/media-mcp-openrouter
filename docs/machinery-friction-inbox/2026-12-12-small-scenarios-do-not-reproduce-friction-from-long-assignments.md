# Small Behaviour Check scenarios did not reproduce friction that came from long Assignments

- **State:** Open
- **Written by:** Team lead, Repair of Pit Stop 4 of batch v1-video-submissions (TASK-85), 2026-12-12

## What happened

Repair Planning gave five orders (TASK-69, 75, 78, 79, 81) a scenario each, kept small as the Repair brief asked. The old side ran three times for each, 15 runs. In every run the agent did the right thing on the old Machinery: it was handed only the question, read the conventions with nothing else on its mind, and found or reasoned its way to the behaviour the order wanted. The real failures had happened deep inside long Assignments, where the agent had the Task on its mind and the rule was missing or far away. The Manager ruled the five orders Proven by Observation.

## What it cost

1,394,144 tokens for 15 runs that proved nothing about the change, and one question to the Manager. The usage limit stopped the session once during this Milestone.

## What would have prevented it

Repair Planning asking, for each order, where the failure happened: in an agent that was asked the question directly, or in one busy with something else. An order of the second kind is Proven by Observation from the start, or gets one old-side run as a probe before three are spent. The Behaviour Check's text could say that a scenario which hands the agent only the question tests whether the rule can be found, not whether an agent busy with a Task follows it.
