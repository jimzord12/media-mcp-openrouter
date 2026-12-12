# 1.5 📘 The flow tree: how it is done

> 🏭 **Factory Floor**: how the factory builds and maintains projects.

### The problem

The work tree says *what* to build. It does not say *how*: who writes, who checks, in what order, and what happens when a check fails.

That "how" is written once, as a recipe, and used by every project.

### How to read the diagram

The flow tree is too big to draw whole: 4 Phases, 14 Stages, dozens of Steps. So the diagram **zooms in**, one level at a time:

1. The **Playbook** defines all **4 Phases**.
2. It opens **one** Phase, **Delivery**, because Delivery is where the code gets built.
3. Inside Delivery, it opens **one** Stage, **Build**, because Build is where a single Task is made.
4. It shows Build's **5 Steps**, in order.

Every other Phase and Stage has the same shape inside. They are listed in 1.5.2, and chapter 4 follows several of them as stories.

![The flow tree, zoomed in on Delivery and Build](../diagrams/c-flow.d2)

| Level | One sentence | Example |
|---|---|---|
| **Playbook** | The written recipe: every Phase, Stage and Step, and which Step follows which result | The factory's default Playbook |
| **Phase** | One of the four big parts of the flow | Delivery |
| **Stage** | A part of a Phase, made of Steps | Build |
| **Step** | The smallest part of the flow: one job, done by one doer | Code Writing |

***These are definitions, not events.*** "Code Writing" is written once in the Playbook. It does not happen; it is *done*, many times, on many Tasks.

## 1.5.1 Playbook

### What it is

The definitions of the flow, as files: Phases, Stages, Steps, each Step's brief (its instructions), and which Step follows each possible result.

### What it is not

The Company Protocol. The Protocol says *who is who* and the rules between roles; the Playbook says *what they do*, Step by Step.

### Good to know

- HQ follows the Playbook like a map: when a Step ends, the Playbook says what comes next (D58).
- Each Release Batch records the Playbook version it pins (D52). An upgrade reaches it only at a Milestone boundary, never in the middle of a Milestone.
- It lives in the factory's own repository, in `playbooks/default/`.

> [!EXAMPLE]
> The Playbook names the Step "Refereeing", its role (the Referee), and its three possible results: `green`, `red-implementer` and `red-tester` (the side that must fix, [1.6](06-cross.md)).

## 1.5.2 Phase

### What it is

One of the four big parts of a project's flow.

| Phase | What it turns into what | Its Stages |
|---|---|---|
| 1 **Discovery** | An idea → an approved Product Brief and a verified setup | Init, Interview, Brief, Setup |
| 2 **Planning** | The brief → an Approved Spec, cut into Release Batches and a Milestone Map | Spec, Slicing |
| 3 **Delivery** | One Milestone → that Milestone, merged, with its evidence | Plan, Build, Harden, Review, Close |
| 4 **Release** | One finished batch → a live version, proven by smoke checks | Readiness, Deploy, Close |

### What it is not

A unit of work. "Delivery" has no branch and no owner; it is a recipe.

> [!EXAMPLE]
> Finish Line runs Discovery and Planning once. Then Delivery runs once per Milestone (M1, M2, …), and Release once per batch (`skeleton`, then the rest).

## 1.5.3 Stage

### What it is

A part of a Phase, made of Steps, that catches one kind of problem.

### Good to know

- Some Stages repeat: **Build** runs once per Task; **Review** runs in Rounds ([1.7](07-repeat.md)).

> [!EXAMPLE]
> Delivery's **Harden** Stage looks for behaviour no test covers yet, after the code is built and before the review.

## 1.5.4 Step

### What it is

The smallest part of the flow, and the factory's **tick**: each finished Step is one commit and push.

### What it is not

The smallest unit of *work*. That is the Task. A Step is a unit of *flow*: five Steps run on every Task.

### Three kinds of Step

By **who does them**:

| Kind | Who | Costs tokens? | Example |
|---|---|---|---|
| 🤖 **Agent Step** | An AI agent, in its role, with a context pack (everything it needs to read, prepared by HQ) | Yes | Contract Writing, by the Implementer |
| ⚙️ **Machine Step** | HQ itself: plain code, no AI | No | Full Verification (CI, the checks GitHub runs on every push, on the final commit) |
| 👤 **Owner Step** | The owner | No | Brief Approval |

> [!EXAMPLE]
> Code Writing for Finish Line's Task 3: the Implementer writes the code, then tells HQ it is done (`hq step finish`). The code and the Step's record are committed and pushed together.

> [!WARNING]
> **Watch out: "every Step is one commit" has open edges.**
>
> Machine Steps and owner Steps have no agent to commit, and the Git keeper commits only a few named records.
>
> Who records their finish, and where, is not decided yet. It is on the open list (G2), for the slice that builds the event format.

> [!TIP]
> **Why make the Step the tick?** A Step that commits and pushes when it finishes is never lost.
>
> A crash or a reboot loses at most the Step that was running.
>
> And the state of the whole run is simply the state of its Steps.
