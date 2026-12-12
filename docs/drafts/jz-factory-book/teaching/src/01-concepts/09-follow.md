# 1.9 One Milestone, followed through both trees

> 🏭 **Factory Floor**: how the factory builds and maintains projects.

### The problem

Definitions alone do not show how the pieces fit together.

So this page follows one real piece of work, Finish Line's Milestone M2, from start to merge, and names every concept on the way.

### The setting

Discovery and Planning have run on the **Project** `finish-line`. Planning cut two **Release Batches**; the first, `skeleton`, has its **Manager**.

M1 is merged. The Manager asks HQ to start M2.

![M2, from start to merge](../diagrams/c-follow.d2)

### Step by step

Each step below names its **work item** (🧱) and its place in the **flow** (📘):

1. **A Delivery run starts on M2.** 🧱 Milestone M2 · 📘 Phase: Delivery.
2. **Start Check, Milestone Study, Task Cutting, Task Examination.** 🧱 M2 · 📘 Stage: Plan. 4 Step instances, 1 of them machine.
3. **Build runs on Task 1, then Task 2, then Task 3,** five Steps each. 🧱 Tasks 1 to 3 · 📘 Stage: Build, once per Task. 15 Step instances.
4. **Task 3's Refereeing Round 1 ends `red-tester`.** A Refereeing Fixes and a Round 2 follow. 🧱 Task 3 · 📘 two more **Rounds**. 2 more instances.
5. **Edge-case Search and Proof Walk, then Harden Fixes.** 🧱 M2 · 📘 Stage: Harden. 2 instances.
6. **Milestone Review Round 1, then Review Fixes.** 🧱 M2 · 📘 Stage: Review, one **Round**. 2 instances.
7. **Full Verification, Evidence and Pull Request, Examination, Merge and Cleanup, Records.** 🧱 M2 · 📘 Stage: Close. 5 instances, 3 of them machine.

### The count

Without the extra Refereeing Round, that is **28 Step instances: 28 ticks**, 4 of them machine Steps that cost no tokens.

At the end, `m/2` is merged into `batch/skeleton`, and the **roll-up** reads M2 as done.

### What each tree contributed

- The **work tree** said *what*: M2 and its three Tasks.
- The **flow tree** said *how*: the five Stages and their Steps, from the Playbook.
- Every step above was one or more **Step instances**, the crossing of the two.

> [!NOTE]
> The two extra instances in step 4 are the normal price of a red Round. Had Task 3 gone red three times, its Refereeing loop would have failed, and the **failure ladder** (1.7.1) would have started with the Team lead.
