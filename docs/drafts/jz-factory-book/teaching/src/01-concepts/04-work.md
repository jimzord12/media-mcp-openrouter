# 1.4 🧱 The work tree: what is built

> 🏭 **Factory Floor**: how the factory builds and maintains projects.

### The problem

A whole app is too big to build, check and ship in one piece.

So the work is cut into smaller and smaller pieces, each with its own name, its own branch or file, and its own owner.

![The work tree](../diagrams/c-work.d2)

Four levels, from big to small. The examples are from **Finish Line**, the small app the book follows ([1.2](02-factory.md)).

| Level | One sentence | Example | Lives in Git as | Owned by |
|---|---|---|---|---|
| **Project** | One product, from `jzf init` to finished | Finish Line (`finish-line`) | The product's repository, with `.factory/project.yaml` | The owner |
| **Release Batch** | The part of the spec taken live together | `skeleton`, Finish Line's first batch | A branch, `batch/<name>` | One Manager (the agent that runs a whole batch) |
| **Milestone** | A slice of a batch, built and merged as one | M2, "list the user's repositories" | A branch, `m/<id>`, and one pull request | One Team lead (the agent that runs one Milestone) |
| **Task** | A piece of a Milestone small enough to build and prove on its own | Task 3, "newest first" | No branch: built on the Milestone's branch | Its Engineers (the agents that write the contract, tests and code, [1.3](03-three-kinds.md)) |

Each item has a name that lasts: `finish-line`, `batch/skeleton`, `m/2`, Task 3.

That is what makes them ***things***: you can point at them, and they stay themselves while their state changes.

## 1.4.1 Project

### What it is

One product the factory builds: the root of the work tree.

### What it is not

The repository. The Project *has* a repository.

### Good to know

- The factory's machine (a Raspberry Pi, [chapter 2](../02-components/01-intro.md)) runs **one active Project at a time** (D51).
- A Project has **one Product Brief** (the one page the owner approves) and **one Approved Spec** (the full plan, which the owner never needs to read).
- **"The run"** means everything one Project does, from `jzf init` to finished. "Where is the run?" means: where is Finish Line now.

> [!EXAMPLE]
> **Finish Line**, the app this book follows. Its short name is `finish-line`. Its repository holds a settings file, `.factory/project.yaml`, with the owner's answers at `jzf init` and the golden path it is built on (the fixed set of tools every app uses, [1.2](02-factory.md)).

## 1.4.2 Release Batch

### What it is

The part of the Approved Spec taken to a live version together.

### What it is not

The Release. The **batch** is the work; the **Release** is the Phase that takes it live ([1.5](05-flow.md)).

### Good to know

- The first batch is always the **walking skeleton** (D56): the thinnest version of the app that still works and deploys from end to end. Ugly is fine. It is released and built on, not thrown away.
- Each batch has **one Manager** ([1.3](03-three-kinds.md)), the role that decides for it.
- A **fix Milestone** is an ordinary Milestone the Manager opens in a batch when its Release fails, or when the owner says **Something's wrong** after a release.

> [!EXAMPLE]
> Planning cuts Finish Line's spec into two batches:
>
> - `skeleton`, the walking skeleton: sign in with GitHub, list the user's repositories, deployed. Its branch is `batch/skeleton`.
> - The rest of the app, in a second batch.

## 1.4.3 Milestone

### What it is

A slice of a Release Batch with one branch, one pull request into the batch's branch, one Team lead and one work container.

### What it is not

Delivery. Delivery is the Phase that builds a Milestone ([1.5](05-flow.md)); it runs once per Milestone.

### Good to know

- Version 1 builds **one Milestone at a time**.
- The **Milestone Map** is Planning's list of Milestones, in order, each with the parts of the spec it delivers.

> [!EXAMPLE]
> M2 of the `skeleton` batch: list the user's repositories. Its branch is `m/2`; it is merged into `batch/skeleton` when done.

## 1.4.4 Task

### What it is

A piece of a Milestone small enough to be built and proven on its own.

### What it is not

One agent's job. Three Engineer roles take part in every Task, one after another (an Implementer, a Tester, a Referee), the Contract First way.

### Good to know

- Tasks have **no branch** of their own: they are built one after another, on the Milestone's branch (D40).
- **Contract First** is version 1's one **Task Way** (how a Task is built): first a contract, then tests written without seeing the code, then the code, then a Referee joins them.

> [!EXAMPLE]
> M2's Task 3: "list the user's repositories, newest first".

> [!WARNING]
> **Watch out: the Shipyard uses the same words for something else.**
>
> The factory's *own* build (the Shipyard) tracks its work as Backlog.md Milestones and Tasks (D36).
>
> Those are to-do items in a tool. This chapter's Milestones and Tasks are units of a product's build.
>
> Same word, two meanings: always ask "on the Factory Floor, or in the Shipyard?"

> [!TIP]
> **Why four levels and not two?** Each level answers a different need.
>
> The batch is what goes *live*. The Milestone is what gets *merged and reviewed*. The Task is what gets *proven*.
>
> Cut any level out, and one of those becomes too big to check.
