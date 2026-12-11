# 4.9 Summary: the page to reread in month four

> 🏭 **Factory Floor**: how the factory builds and maintains projects.

### `jzf init`

Builds the whole Git path before any agent runs: repository, token in Doppler, mirror, the `main` guard's baseline, then the control container and the Interviewer.

### The interview

Runs in Rounds, one topic each, every Round pushed. Readiness Check, Product Brief, a fresh Reviewer, fixes, then ***Brief Approval is the owner's***. HQ then starts the Architect and the Manager; Delivery waits for Setup Verify.

### One Task, Contract First

Contract → Contract Examination → blind tests (all failing) → code → Refereeing in Rounds. The Referee's Outcome names the side that must fix. HQ derives the next Step and counts: three red Rounds and the Step fails.

### A Milestone

`hq start milestone` → Start Check → Plan (Study, Cutting, the Manager's Task Examination) → Build → Harden → Review Rounds → Full Verification on CI → pull request → the Manager's Examination → merge, cleanup, Records.

### A Release

Release Candidate on CI → Pre-launch Check by name → merge and tag → Vercel deploys → Smoke Proof Walk → Log Watch → "it's live" → Friction Triage. A failure rolls forward with a fix Milestone. **Something's wrong** from the owner becomes a fix Milestone too.

### A reboot

HQ rebuilds records from Git, reconciles, makes unfinished Steps ready again (attempt 2), recreates containers, restores standing roles with `hq status --mine`. The worktree is reset to the Step's base commit. Lost: the turn in progress.

### A usage limit

HQ sees it through Herdr, marks the Steps waiting until the reset, queues events, and at the reset prompts each idle agent to continue. **Pause and resume** use the same wake.

### The thread through every story

Agents decide who works; HQ executes, keeps the count and keeps time.

> [!EXAMPLE]
> In Finish Line's M2: the Team lead decided who worked on Task 3 (Implementer, Tester, Referee). HQ counted Task 3's two Refereeing Rounds, and woke the Implementer at 15:00 after the usage limit.
