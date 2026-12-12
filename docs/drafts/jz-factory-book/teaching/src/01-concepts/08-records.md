# 1.8 🧾 What a Step instance leaves behind

> 🏭 **Factory Floor**: how the factory builds and maintains projects.

### The problem

If the factory only kept the code, nobody could tell later *why* it looks that way, what was checked, or what was decided.

So every Step instance ([1.6](06-cross.md)) leaves records. The factory's state is built from them, not stored beside them.

### The five kinds of record

| Record | Says | Kept where | Example |
|---|---|---|---|
| **Work record** | What the work produced or decided | In Git, committed with the Step's work | `step.finished` for Code Writing on Task 3, with its commit and cost |
| **Runtime event** | What the machine is doing | HQ's database, for 30 days | `step.waiting`: usage limit, until 15:00 |
| **Engineer report** | What an Engineer tells its Team lead | A file in the Step's own commit | The Referee: two failures, both on the Tester's side |
| **Finding record** | One problem a check found | Work record | Review Round 1: three findings, two must be fixed |
| **Decision record** | A decision and its reason | Work record | The Manager records the owner's answer to the callback-address Blocker ([1.8.1](#181-questions-that-leave-the-step-instance)), with its reason |

### Good to know

**The rule of thumb:** the truth about the **work** is in Git; the truth about the **machine** is in HQ's database.

> [!EXAMPLE]
> Task 3's Code Writing leaves a work record in Git: `step.finished`, with its commit and its cost.
>
> While it waited out a usage limit, HQ's database held the runtime event `step.waiting`, until 15:00. After 30 days that event is gone; the work record stays.

## 1.8.1 Questions that leave the Step instance

### What they are

Some records ask someone else to decide. They differ by who answers, and whether the work stops:

| Record | From → to | Does the work stop? | Example |
|---|---|---|---|
| **Escalation** | Team lead → Manager | Not stated in the design yet (G19). The Manager's answer becomes an outcome on the escalated Step | The Team lead cannot tell whether a criterion is wrong |
| **Product Question** | An agent → the owner, later | No: the agent takes a default, logs it, and goes on | "Does an archived repository still show?" Default: no |
| **Blocker Decision** | An agent (usually the Manager) → the owner, now | Yes, until the owner answers | The GitHub App's callback URL points at a preview address; only the owner can change it |

> [!TIP]
> **Why can a Product Question not block?** Version 1 runs unattended (Autopilot).
>
> A product choice with a sensible default is taken, logged, and shown in Needs you (the Web App's list of what needs the owner).
>
> The owner can change it later. Only what the work *cannot* go on without becomes a Blocker.

> [!EXAMPLE]
> While building M2, an agent is unsure whether an archived repository should still show in Finish Line's list.
>
> It records a Product Question, takes the default ("no"), and goes on. The owner sees it later in Needs you, and can change it.
