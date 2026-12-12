# 4.7 A Pi reboot in the middle of a Milestone

> 🏭 **Factory Floor**: how the factory builds and maintains projects.

### The problem

The power goes out while M2's Task 3 is in Code Writing. When the Pi comes back, nothing runs: Docker does not restart containers on its own.

Who puts everything back, and what is lost?

### The setting

Finish Line, M2, Task 3. Code Writing was half done; Tasks 1 and 2 are finished and pushed.

![A Pi reboot mid-Milestone](../diagrams/f4-reboot.d2)

### Step by step

1. **HQ starts and rebuilds its work records from Git.** Its SQLite copy of them is only a cache.
2. **Reconciliation.** HQ compares its runtime state with what Docker (and GitHub) report.
3. **Unfinished Steps become ready again.** A Step that was running with no finish goes back to ready, its attempt counter raised to 2.
4. **HQ recreates the containers:** the project's control container and M2's work container. The workspace survived, so the start script fetches instead of cloning.
5. **HQ restores the standing roles** (the Manager, the Team lead) with one fixed prompt: run `hq status --mine`.
6. **The Team lead runs it…**
7. **…and gets its resume pack,** built from the work records, the **Context Bank** (the Team lead's own notes on the Milestone) and the decision log. It lists Code Writing for Task 3 as ready again.
8. **Engineers are not standing roles,** so the Team lead restarts the Implementer (`hq start engineer implementer --task 3`).
9. **HQ starts a pane.**
10. **The Implementer starts the Step,** attempt 2.
11. **HQ resets the worktree** to the Step's base commit, so half-done work from attempt 1 is never committed.

### What was lost, and what was not

- **Lost:** the half-finished turn of Code Writing.
- **Not lost:** every finished Step. It is on GitHub, or, if GitHub was unreachable, its bundle waits in `out/` and is pushed on retry.

### What it is not

***A reboot is not a new Step instance.*** Code Writing for Task 3 runs again as attempt 2 of the same instance ([1.6](../01-concepts/06-cross.md)).

> [!WARNING]
> **Repeated crashes climb the ladder.** A crash, reboot or out-of-memory kill reruns a Step at most twice. A second out-of-memory kill makes it `failed (resource)`.

### Good to know

> [!TIP]
> **Every Step must be safe to run again.** That rule is what makes this story short. The tick is a finished Step: commit and push together.

> [!NOTE]
> **Open (G14).** Where the Context Bank lives (committed, or only in the workspace) is settled in slice 3.

> [!NOTE]
> **Still to prove.** Spike S6 pulls the plug mid-run on the real Pi, since a power cut can also damage Docker's own files on the SD card.

> [!EXAMPLE]
> The Pi comes back. M2's Team lead runs `hq status --mine`, reads "Code Writing for Task 3: ready, attempt 2", and restarts the Implementer.
>
> Tasks 1 and 2 are untouched: they were already pushed.
