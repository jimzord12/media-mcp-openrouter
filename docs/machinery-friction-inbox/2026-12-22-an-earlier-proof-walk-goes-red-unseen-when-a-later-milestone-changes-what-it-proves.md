# An earlier Proof Walk goes red unseen when a later Milestone changes what it proves

- **State:** Open
- **Written by:** Team lead, Milestone 3 of v1-video-submissions (TASK-67), 22 December 2026, from the Edge-case Tester's report of Proof Walk Run
- **Ratings (Pit Stop after Milestone 3 of v1-video-submissions):** Impact Major, Complexity Small, Risk Low. Skips: 1
- **Triage Card (Pit Stop after Milestone 3 of v1-video-submissions):** card 1 of 5; Skip, decided by the Manager on the owner's behalf (decision 38)

## What happened

Milestone 2's Proof Walk (`docs/specs/v1-video-submissions/proof-walk-milestone-2/walk.mjs`) proved, under V13, that a request while the provider is `openrouter` is refused before any reservation. TASK-67.3 of Milestone 3 opened that gate on purpose. Its Task Contract listed every test that pinned the closed gate and what each becomes; it did not list the walk, and no check of Build runs an earlier Milestone's walk: Task Check and Commit runs the Task's tests and the checks of the parts the Task changed.

So from TASK-67.3's commit (`d13c076`) the committed walk of Milestone 2 exited 1, with V13 FAIL. Nobody saw it for three more Tasks. It showed only in Harden, because this Milestone's brief asked for that walk to be changed for another reason (the Manager's decision 35), and the Edge-case Tester ran it first.

## What it cost

Nothing broke: the code was right and the proof was out of date, and the Edge-case Tester replaced the proof in the same Assignment. Without the brief's unrelated ask, a walk the Manager reruns in Examine as a record of Milestone 2 would have stayed red on the Batch Branch, and a later reader would have read a failing proof of a delivered criterion.

## What would have prevented it

Either of:

- Full Verification, and a Task Check whose Task removes or reverses a behaviour an earlier Milestone delivered, also running the Proof Walks of the batch's earlier Milestones, so a walk that a later change makes untrue is seen where the change is made;
- or a Proof Walk being a record of its Milestone that is not expected to pass later (as its `able-to-fail.txt` already is), said so where the rules of a Proof Walk are, so nobody reruns it as a current check.

Today the rules say neither, and the two readings ask for different things of every later Milestone.

A second, smaller friction from the same report: `createService` takes no test hook, so the two proofs of Milestone 2's walk that force an interleaving keep service wiring of their own, which can drift from `service.ts`. That is a fact of the product's seams, not of the Machinery; it is in the Milestone Notes.
