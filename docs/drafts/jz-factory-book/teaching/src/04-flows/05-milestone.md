# 4.5 A Milestone, from start to merge

> 🏭 **Factory Floor**: how the factory builds and maintains projects.

### The problem

A Milestone runs for hours, with a dozen agents one after another.

Someone must start it, someone must check each Stage, and the result must reach the batch's branch only when proven.

### The setting

Finish Line's M2, "list the user's repositories", three Tasks. M1 is already merged.

![A Milestone, start to merge](../diagrams/f4-milestone.d2)

### Step by step

1. **The Manager asks:** `hq start milestone M2`.
2. **HQ checks its guards** (Setup Verify has passed; at most one Milestone runs at a time: over the cap, the start is refused, not queued, and the Manager asks again later), runs the **Start Check** (a machine Step: inputs present, branch clean), and creates M2's work container from the pinned image.
3. **HQ starts the Team lead** in it.
4. **Plan Stage.** The Team lead runs Milestone Study and Task Cutting, and finishes each.
5. **Task Examination.** The Manager, prompted through its `hq wait --for`, checks the cut and finishes with `approve`.
6. **Build Stage.** Every Task runs the story of 4.4, one Task after another, in one **worktree** (a working folder of its own) on branch `m/2`.
7. **Harden and Review.** The Edge-case Tester searches for untested behaviour and writes the Proof Walk; the Implementer fixes what it finds (Harden Fixes). Fresh Reviewers then review in Rounds, with Review Fixes between, until a Round has no **Required** finding (one that must be fixed). At the Rigor Round limit, the Manager takes an Open Findings Decision.
8. **Full Verification** (a machine Step). HQ runs CI on the final commit, every browser test included…
9. …and CI answers `green`. A CI result is *observed*, not claimed: agents cannot change the workflows. HQ also lists every change the Milestone made to test settings, `package.json` scripts and dependencies, and every test switched off (`.skip`) or singled out (`.only`). The Reviewer and the Examination must address each line.
10. **Evidence and Pull Request.** The Team lead opens the pull request from `m/2` into `batch/<name>` (`hq pr open`).
11. **The Examination.** The Manager reads the diff and the CI result for the same commit, and finishes with `approve`.
12. **Merge and Cleanup.** The Team lead runs `hq pr merge`.
13. **HQ merges** on GitHub and deletes `m/2`.
14. **HQ removes the worktree,** and the Git keeper commits the Milestone's **Records** onto `batch/<name>`.

### Then

M2's container is no longer needed, and the Manager can start M3.

### What it is not

***A Referee's `green` is not enough to merge.*** Every check that gates a merge runs on CI.

> [!TIP]
> **Why CI.** An agent with a shell could fake an `hq` call. It cannot fake a CI result from a workflow it cannot change.

### Good to know

**Cost.** About 13 Steps per Milestone (2 more per extra Review Round), plus about 5 per Task.

> [!WARNING]
> **A red Full Verification** creates a Review Fixes Step, with CI's failures as its findings. Then Full Verification runs again, within the Rigor Round limit.

> [!EXAMPLE]
> M2 ends after 28 Step instances, plus the 2 of Task 3's extra Refereeing Round ([1.9](../01-concepts/09-follow.md)).
>
> HQ merges M2's branch into the `skeleton` batch's branch, the Records follow, and the Manager is free to start M3.
