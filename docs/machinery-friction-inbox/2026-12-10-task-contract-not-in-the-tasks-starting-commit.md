# The approved Task Contract is not in the commit the Engineers' worktrees start from

- **State:** Closed, fixed (Proven by Observation): no Friction Report from Milestone 2 of v1-video-submissions (TASK-66) shows the friction came back; settled in Inbox Reading of the Pit Stop after that Milestone, 12 December 2026. Before that: Watching: Machinery Improvement Order TASK-81 is done, in Repair Milestone 2 of Pit Stop 4 (TASK-85, pull request #114), Proven by Observation; the next Pit Stop's Inbox Reading settles it. Before that: Ordered: the Manager decided Fix Now on the owner's behalf (Pit Stop after Milestone 1 of v1-video-submissions, experiment package the owner approved on 11 December 2026); Machinery Improvement Order TASK-81
- **Written by:** Team lead, Milestone 3 of batch v1-shared-service (TASK-25), 2026-12-10, from TASK-25.1's Tester report
- **Ratings (Pit Stop after Milestone 1 of v1-video-submissions):** Impact Minor, Complexity Small, Risk Medium. Skips: 0
- **Triage Card (Pit Stop after Milestone 1 of v1-video-submissions):** card 14 of 16; the Manager recommends Fix Now

## What happened

Build writes a Task's start (its starting commit) in the Task's entry when the first Assignment starts, which for Contract First is Task Contract Writing. The contract is approved after that, and kept in the Task's entry. CONVENTIONS' "Worktrees for the Implementer, the Tester and the Referee" makes each worktree from the Task's starting commit. So the Tester's worktree holds the Task's entry without its contract, and the contract reaches the Engineers only through the brief.

In TASK-25.1, the Team lead's brief for the Tester left the contract out by mistake (a placeholder in its place) and pointed to the Task's entry as the fallback. The Tester found no contract there, at the starting commit, and rightly stopped rather than look at the main checkout.

## What it cost

One stopped Tester run, and its tokens, before the contract was handed over as a file.

## What would have prevented it

A fixed place for the approved contract that the Engineers' worktrees can read: for example, the brief always hands the contract as a file outside the worktrees, or the worktrees start from a commit that holds the approved contract. The fallback in a brief should never point at a record the worktree cannot hold.
