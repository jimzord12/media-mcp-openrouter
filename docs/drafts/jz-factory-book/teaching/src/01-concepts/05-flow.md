# 1.5 📘 The flow tree: how it is done

> 🏭 **Factory Floor**: how the factory builds and maintains projects.

**The problem.** The work tree says *what* to build. It does not say *how*: who writes, who checks, in what order, and what happens when a check fails.

That "how" is written once, as a recipe, and used by every project.

![The flow tree](diagrams/c-flow.svg)

| Level | One sentence | Example |
|---|---|---|
| **Playbook** | The written recipe: every Phase, Stage and Step, and which Step follows which result | `playbooks/default/` |
| **Phase** | One of the four big parts of the flow | Delivery |
| **Stage** | A part of a Phase, made of Steps | Build |
| **Step** | The smallest part of the flow: one job, done by one doer | Code Writing |

***These are definitions, not events.*** "Code Writing" is written once in the Playbook. It does not happen; it is *done*, many times, on many Tasks.

## 1.5.1 Playbook

**What it is.** The definitions of the flow, as files: Phases, Stages, Steps, each Step's brief, and which Step follows each possible result.

**What it is not.** The Company Protocol. The Protocol says *who is who* and the rules between roles; the Playbook says *what they do*, Step by Step.

**Example.** The Playbook names the Step "Refereeing", its role (the Referee), and its three possible results: `green`, `red-implementer`, `red-tester`.

- HQ follows the Playbook like a map: when a Step ends, the Playbook says what comes next (D58).
- Each Release Batch **pins** the Playbook version it runs (D52), so the recipe never changes under a running batch.

## 1.5.2 Phase

**What it is.** One of the four big parts of a project's flow.

| Phase | What it turns into what | Its Stages |
|---|---|---|
| 1 **Discovery** | An idea → an approved Product Brief and a verified setup | Init, Interview, Brief, Setup |
| 2 **Planning** | The brief → an Approved Spec, cut into Release Batches and a Milestone Map | Spec, Slicing |
| 3 **Delivery** | One Milestone → that Milestone, merged, with its evidence | Plan, Build, Harden, Review, Close |
| 4 **Release** | One finished batch → a live version, proven by smoke checks | Readiness, Deploy, Close |

**What it is not.** A unit of work. "Delivery" has no branch and no owner; it is a recipe.

## 1.5.3 Stage

**What it is.** A part of a Phase, made of Steps, that catches one kind of problem.

**Example.** Delivery's **Harden** Stage looks for untested behaviour, after the code is built and before the review.

- Some Stages repeat: **Build** runs once per Task; **Review** runs in Rounds (1.7).

## 1.5.4 Step

**What it is.** The smallest part of the flow, and the factory's **tick**: each finished Step is one commit and push.

**What it is not.** The smallest unit of *work*. That is the Task. A Step is a unit of *flow*: five Steps run on every Task.

Steps come in three kinds, by **who does them**:

| Kind | Who | Costs tokens? | Example |
|---|---|---|---|
| 🤖 **Agent Step** | An AI agent, in its role, with a context pack (everything it needs to read, prepared by HQ) | Yes | Contract Writing, by the Implementer |
| ⚙️ **Machine Step** | HQ itself: plain code, no AI | No | Full Verification (CI on the final commit) |
| 👤 **Owner Step** | The owner | No | Brief Approval |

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
