# A Task Contract was approved with a fact about PostgreSQL that nobody had run

- **State:** Closed, fixed (Proven by Observation): no Friction Report from Milestone 3 of v1-video-submissions (TASK-67) shows the friction came back, and its Milestone Notes show the new rule at work: each fact was run, or recorded as not run with its source; settled in Inbox Reading of the Pit Stop after that Milestone, 22 December 2026. Before that: Watching: Machinery Improvement Order TASK-87 is done, in Repair Milestone 1 of Pit Stop 5 (TASK-92, pull request #118), Proven by Observation after its probe was ruled right; the next Pit Stop's Inbox Reading settles it. Before that: Ordered: the Manager decided Fix Now on the owner's behalf (Pit Stop after Milestone 2 of v1-video-submissions, experiment package the owner approved on 11 December 2026); Machinery Improvement Order TASK-87
- **Written by:** Team lead, Milestone 2 of v1-video-submissions (TASK-66), 12 December 2026
- **Ratings (Pit Stop after Milestone 2 of v1-video-submissions):** Impact Major, Complexity Small, Risk Low. Skips: 0
- **Triage Card (Pit Stop after Milestone 2 of v1-video-submissions):** card 1 of 5; the Manager recommends Fix Now

## What happened

The Task Contract of TASK-66.1 gave, for each constraint of the new table, the PostgreSQL error code a violation raises. One was wrong: it said a delete blocked by an `ON DELETE RESTRICT` foreign key raises `23503`. PostgreSQL 18 raises `23001`. The Implementer that wrote the contract said in its report that it was confident of the code and had not run it. Task Contract Writing is an Assignment that writes no code and runs no check, and Task Contract Examination checks a draft against the criteria and the rules for clauses, not its facts. The Team lead approved the draft as it was.

The Tester found it, because it ran its tests against a stand-in built to the contract, which Blind Test Writing does not ask for. The Team lead then ran the delete itself and corrected the clause before any code was written.

## What it cost

One correction of the approved contract and one more commit of records. Without the Tester's stand-in it would have been a failure in the first Referee Round, on the Contract Side, with both Engineers reworking.

## What would have prevented it

The Team lead running, before it approves, each fact a contract states about an outside system that its writer marks as not run. The disposable test database was already up.
