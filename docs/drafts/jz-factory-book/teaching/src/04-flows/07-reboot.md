# 4.7 A Pi reboot in the middle of a Milestone

> 🏭 **Factory Floor**: how the factory builds and maintains projects.

**The problem.** The power goes out while M2's Task 4 is in Code Writing. When the Pi comes back, nothing runs: Docker does not restart containers on its own. Who puts everything back, and what is lost?

**Example.** Finish Line, M2, Task 4. Code Writing was half done; Tasks 1 to 3 are finished and pushed.

![A Pi reboot mid-Milestone](diagrams/f4-reboot.svg)

1. **HQ starts and rebuilds its work records from Git.** Its SQLite copy of them is only a cache.
2. **Reconciliation.** HQ compares its runtime state with what Docker (and GitHub) report.
3. **Unfinished Steps become ready again.** A Step that was running with no finish goes back to ready, its attempt counter raised to 2.
4. **HQ recreates the containers:** the project's control container and M2's work container. The workspace survived, so the start script fetches instead of cloning.
5. **HQ restores the standing roles** (the Manager, the Team lead) with one fixed prompt: run `hq status --mine`.
6. **The Team lead runs it…**
7. **…and gets its resume pack,** built from the work records, the Context Bank and the decision log. It lists Code Writing for Task 4 as ready again.
8. **Engineers are not standing roles,** so the Team lead restarts the Implementer (`hq start engineer implementer --task 4`).
9. **HQ starts a pane.**
10. **The Implementer starts the Step,** attempt 2.
11. **HQ resets the worktree** to the Step's base commit, so half-done work from attempt 1 is never committed.

**What was lost:** the half-finished turn of Code Writing. **What was not:** everything up to the last finished Step, which is on GitHub.

> [!TIP]
> **Every Step must be safe to run again.** That rule is what makes this story short. The tick is a finished Step: commit and push together.

> [!WARNING]
> **Repeated crashes climb the ladder.** A crash, reboot or out-of-memory kill reruns a Step at most twice. A second out-of-memory kill makes it `failed (resource)`.

> [!NOTE]
> **Still to prove.** Spike S6 pulls the plug mid-run on the real Pi, since a power cut can also damage Docker's own files on the SD card.
