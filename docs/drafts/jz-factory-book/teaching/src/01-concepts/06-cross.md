# 1.6 ✖️ Where the trees cross: the Step instance

> 🏭 **Factory Floor**: how the factory builds and maintains projects.

### The problem

The work tree ([1.4](04-work.md)) is a list of things to build. The flow tree ([1.5](05-flow.md)) is a recipe. Neither one *happens*.

What actually happens is one Step of the recipe, done once, on one piece of the work.

That is a **Step instance**: the one thing in the factory that runs.

![A Step instance: one Step, on one work item](../diagrams/c-cross.d2)

### What it is

One Step, done once, on one work item.

- **From the flow tree:** the Step, for example Refereeing.
- **From the work tree:** the work item, for example Task 3 of Milestone M2.
- It has a state (running, done…), a result, a commit, and its own events file.

### What it is not

- **Not the Step.** The Step is one line of the recipe, written once in the Playbook. Its instances are the times it is done.
- **Not the agent.** The agent does the work of an instance; the instance is the record of that one piece of work.

### Good to know

***Everything that happens in the factory is a Step instance.*** Starting a container, writing code, a review, a deploy: each is one, or part of one.

> [!EXAMPLE]
> "Refereeing, Round 2, on Task 3 of M2" is one Step instance.

## 1.6.1 Which work item each Phase works on

### What it is

Each Phase works on a different level of the work tree.

| Phase | One run of it works on | How many runs | Example |
|---|---|---|---|
| Discovery | The Project | Once per Project | `finish-line` |
| Planning | The Project | Once per Project (the spec can be amended later) | `finish-line`, cut into two batches |
| Delivery | One Milestone (its Build Stage: one Task at a time) | Once per Milestone, fix Milestones included | M2; its Build on Task 1, then 2, then 3 |
| Release | One Release Batch | Once per batch, and again after a fix | `skeleton` |

So "Delivery, once per Milestone" speaks of a **Phase run**: one run of the Phase on one work item.

### What it is not

The Phase itself. The Phase is part of the recipe, and the recipe never fails; a Phase *run* can.

> [!EXAMPLE]
> "The Release failed" means: the `skeleton` batch's Release run failed. The Release Phase in the Playbook is unchanged.

## 1.6.2 What makes an instance itself

### What it is

A Step instance is told apart from every other by three things:

- **the Step** (Refereeing),
- **the work item** (Task 3 of M2),
- **the Round**, when the Step repeats (Round 2).

### What it is not

The **attempt** number ([1.7](07-repeat.md)). That is a counter on the instance, not part of its name: a crash reruns the *same* instance.

> [!NOTE]
> The design text lists the attempt as part of a Step instance's name, but its state diagram reruns the same instance. This book follows the state diagram. The testing session confirms it (open list, G5).

> [!EXAMPLE]
> Code Writing on Task 3 of M2 is killed by a reboot of the factory's machine ([4.7](../04-flows/07-reboot.md)). When it runs again, it is still that same instance, now on attempt 2.

## 1.6.3 State and result

### What it is

A Step instance has two different things that are easy to mix up:

| | What it says | Values | Example |
|---|---|---|---|
| **State** | *Where* the instance is now | pending, ready, running, waiting, done, failed, skipped | `waiting: usage-limit, until 15:00` |
| **Outcome** | *How* a finished instance ended | Set by each Step's brief | Refereeing: `green`, `red-implementer` or `red-tester` |

- The agent names the Outcome when it finishes.
- HQ reads the Playbook and creates the next instance from it.

### What it is not

A state on anything bigger. **Nothing above a Step instance has a state of its own.** A Task, a Stage, a Milestone or a Phase run is *read off* its Step instances (the **roll-up**).

For instance, M2 is "failed" while one of its Step instances is failed and nobody has decided what to do.

> [!TIP]
> **Why only one thing with state?** One source of truth.
>
> If a Milestone kept its own state too, the two could disagree after a crash. Here there is nothing to disagree.

> [!NOTE]
> **What replaced the "Assignment"?** The first factory called one agent started once, with one brief and one report, an Assignment.
>
> In this design the brief (the context pack) and the report come **per Step instance**. The word is not used.

> [!EXAMPLE]
> The Referee finishes Refereeing Round 1 on Task 3 with `hq step finish --outcome red-tester` (the Tester's side has the problem).
>
> HQ reads the Playbook and creates the next instances: a Refereeing Fixes for the Tester, then Refereeing Round 2, which ends `green` ([1.9](09-follow.md)).
