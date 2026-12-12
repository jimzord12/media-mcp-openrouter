# 1.10 Summary: the page to reread in month four

> 🏭 **Factory Floor**: how the factory builds and maintains projects.

### The factory

It builds web apps with as little of the owner's attention as possible, trading tokens for attention. The owner makes product decisions only: a first sitting, then only Blocker Decisions.

### Three kinds of words

- **Component:** a thing that runs (Factory HQ, a container). Chapter 2.
- **Role:** an agent's job, inside a component (Manager, Implementer).
- **Concept:** an idea the work is described in (Milestone, Step).

### The two trees of concepts

- 🧱 **The work** (*what* is built): **Project** → **Release Batch** (`batch/<name>`, one Manager; the first is the walking skeleton) → **Milestone** (`m/<id>`, one pull request, one Team lead) → **Task** (no branch; small enough to build and prove on its own).
- 📘 **The flow** (*how*, written once in the **Playbook**): **Phase** (Discovery, Planning, Delivery, Release) → **Stage** → **Step** (agent, machine or owner). These are definitions, not events.

> [!EXAMPLE]
> Work: `finish-line` → `skeleton` → M2 → Task 3. Flow: Delivery → Build → Refereeing.

### Where they cross

A **Step instance** is one Step done on one work item: the only thing that runs, and the only thing with a state.

- Discovery and Planning work on the Project; Delivery on one Milestone (Build on one Task); Release on one batch.
- An instance is named by its Step, its work item and its Round. Its **state** says where it is; its **Outcome** says how it ended. HQ creates the next instance from the Outcome.
- Everything above it (a Task, a Milestone, a Phase run) is a **roll-up** of its instances.

> [!EXAMPLE]
> Refereeing on Task 3 of M2, Round 2: one Step instance. M2 took 30: the 28 of a clean run, plus 2 for Task 3's extra Refereeing Round.

### When things repeat

- **Attempt:** the machine failed; the same instance reruns (at most twice).
- **Round:** the work failed; a new instance runs after a fix.
- **Loop:** Rounds up to a limit (Refereeing 3; reviews 1 to 3, by Rigor). HQ counts.
- **Failure ladder:** Team lead, then Manager, then stuck; the owner only for a product choice.

### What is left behind

Work records in Git (the truth about the work); runtime events in HQ's database (the truth about the machine); reports, findings and decisions. A Product Question takes a default and goes on; a Blocker Decision stops and waits for the owner.
