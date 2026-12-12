# 2.6 🔐 The Git side: how code gets in and out

> 🏭 **Factory Floor**: how the factory builds and maintains projects.

### The problem

The product's code lives on GitHub, in a **private** repository.

Containers cannot reach GitHub with any credential ([2.3](03-trust.md)). So how does code get in and out?

![How code gets in and out](../diagrams/git.d2)

### How to read the diagram

Follow the arrows round in a circle:

- **In:** GitHub → Git keeper → mirror → the container's workspace. The container reads a copy; it never talks to GitHub.
- **Out:** the container's workspace → HQ (a bundle, through the mailbox) → Git keeper → GitHub. Only the keeper pushes.

## 2.6.1 The product repository

### What it is

One private GitHub repository per product, created by `jzf init` from the template.

It holds the product's code, plus a `.factory/` folder:

| In `.factory/` | What | Example |
|---|---|---|
| `project.yaml` | The Init answers and the pinned golden path | Finish Line is built on `next-hono@1.0.0` |
| `engines.yaml` | Model and effort per role | The Implementer's model and effort |
| `events/<step-instance>.jsonl` | The work records: **the durable truth about the work** | The records of Refereeing Round 2 on Task 3 |
| `reports/<step-instance>.md` | Engineers' reports to their Team lead | The Implementer's report on Task 3's Code Writing |
| The batch's pins | Factory package version, image digest, Claude Code version | The image digest the `skeleton` batch keeps |

### What it is not

**Not the Project.** The Project is the product being built ([1.4.1](../01-concepts/04-work.md#141-project)); the repository is where its code and records live.

### Good to know

**Its branches:**

- `main`: what is live;
- `plan`: Discovery and Planning;
- `batch/<name>`: one per Release Batch;
- `m/<id>`: one per Milestone.

> [!EXAMPLE]
> Finish Line's repository has `main`, `plan`, `batch/skeleton` for its first batch, and `m/2` for Milestone M2, where Task 3's code is built.

## 2.6.2 The mirror

### What it is

A trusted bare copy of the product repository (a copy with the history only, no working files), kept by the Git keeper on the Pi.

### What it is not

**Not writable from a container.** It is mounted **read-only** in every container of that project, as the `origin` remote (the place Git fetches from).

### Good to know

- A new container clones from it, with no credential needed.
- `hq sync` asks the keeper to refresh it from GitHub; the agent then runs `git fetch origin`.

> [!EXAMPLE]
> When HQ creates M2's work container, the container clones Finish Line from the mirror, with no token.
>
> Later, to get the newest `m/2` from GitHub, an agent runs `hq sync`, then `git fetch origin`.

## 2.6.3 The Git keeper

### What it is

A long-running, **trusted** container, from its own image.

It holds each product's mirror, and HQ's GitHub tokens (as files in memory, never on the card).

**It is the only thing that pushes to GitHub.**

### What it is not

**Not a worker container.** No agent runs in it, and no agent can reach it. Only HQ hands it work.

### Good to know

**How a push happens, in short:**

1. The agent's `hq step finish` writes a **bundle**: one file with the Step's commits.
2. HQ copies the bundle into the keeper's drop folder.
3. The keeper makes a fresh repository, fetches **the exact commit HQ named** from the bundle, and pushes it, fast-forward only (only adding commits on top, never rewriting).

**What it refuses:** any push to `main`; any push that is not fast-forward; any change to `.github/workflows/` (its tokens lack that permission, D48).

> [!TIP]
> **Why a bundle, not the workspace itself?** (D47)
>
> The workspace is agent-controlled. Its `.git/config` could redirect a push or run a command.
>
> A bundle is pure data: no config, no hooks come with it.

> [!EXAMPLE]
> Task 3's Implementer finishes Code Writing. The Git keeper pushes the exact commit HQ named to `m/2` on GitHub ([2.9](09-one-job.md)).

## 2.6.4 GitHub

### What it is

External. It holds the product repositories, their pull requests, and **CI** (GitHub Actions).

### What it is not

**Not where the factory checks every Step.** CI runs only two things: Full Verification at the end of each Milestone, and the Release.

### Good to know

Agents cannot change the workflows (D48), so a CI result is **observed**, not claimed.

> [!EXAMPLE]
> At the end of M2, CI runs Full Verification on GitHub. HQ reads the result from GitHub itself, so no agent can report a pass that did not happen.
