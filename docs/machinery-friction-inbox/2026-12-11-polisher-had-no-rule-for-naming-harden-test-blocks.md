# The Polisher had no rule for how a test block added in Harden is named

- **State:** Closed, fixed (Proven by Observation): no Friction Report from Milestone 2 of v1-video-submissions (TASK-66) shows the friction came back; settled in Inbox Reading of the Pit Stop after that Milestone, 12 December 2026. Before that: Watching: Machinery Improvement Order TASK-79 is done, in Repair Milestone 2 of Pit Stop 4 (TASK-85, pull request #114), Proven by Observation; the next Pit Stop's Inbox Reading settles it. Before that: Ordered: the Manager decided Fix Now on the owner's behalf (Pit Stop after Milestone 1 of v1-video-submissions, experiment package the owner approved on 11 December 2026); Machinery Improvement Order TASK-79
- **Written by:** Team lead, from the Polisher's report, Milestone 1 of batch v1-video-submissions (TASK-65), 2026-12-11
- **Ratings (Pit Stop after Milestone 1 of v1-video-submissions):** Impact Minor, Complexity Small, Risk Low. Skips: 0
- **Triage Card (Pit Stop after Milestone 1 of v1-video-submissions):** card 12 of 16; the Manager recommends Fix Now

## What happened

The Edge-case Tester named its new test blocks in `shared/` after the Step that added them ("Edge-case Search (TASK-65): ..."). The root's tests do name blocks that way, in section comments and one test name; `shared/` names a block for what it tests and never for a Step. The Team lead's brief told the Polisher to follow the house style, so the Polisher had to read both parts' test files to find that there are two, and renamed the `shared/` blocks.

The Polisher's profile also asks for the Proof Walk before and after the tidy, and the brief listed only the run after. The Polisher ran both, and stashed its edits for the first.

## What it cost

Some of the Polisher's time, and a rename the Edge-case Tester could have saved.

## What would have prevented it

One line in the conventions on how a test block is named (for what it tests, with the Step that added it in a comment at most), read by the Edge-case Tester and the Polisher. And the Team lead's brief for the Polisher naming the Proof Walk run before the tidy.
