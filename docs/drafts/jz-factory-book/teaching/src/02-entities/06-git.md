# 2.6 🔐 The Git side: how code gets in and out

> 🏭 **Factory Floor**: how the factory builds and maintains projects.

The product's code lives on GitHub, in a **private** repository.

Containers cannot reach GitHub with any credential. So how does code get in and out?

![How code gets in and out](diagrams/git.svg)

## 2.6.1 The product repository

**What it is.** One private GitHub repository per product, created by `jzf init` from the template.

**It holds** the product's code, plus a `.factory/` folder:

| In `.factory/` | What |
|---|---|
| `project.yaml` | The Init answers and the pinned golden path, for example `next-hono@1.0.0` |
| `engines.yaml` | Model and effort per role |
| `events/<step-instance>.jsonl` | The work records: **the durable truth about the work** |
| `reports/<step-instance>.md` | Engineers' reports to their Team lead |
| The batch's pins | Factory package version, image digest, Claude Code version |

**Its branches:** `main`; `plan` (Discovery and Planning); `batch/<name>` (one per Release Batch); `m/<id>` (one per Milestone).

## 2.6.2 The mirror

**What it is.** A trusted bare copy of the product repository, kept by the Git keeper on the Pi.

**How containers use it:** it is mounted **read-only** in every container of that project, as the `origin` remote.

A new container clones from it, with no credential needed.

`hq sync` asks the keeper to refresh it from GitHub; the agent then runs `git fetch origin`.

## 2.6.3 The Git keeper

**What it is.** A long-running, **trusted** container, from its own image.

**It holds:** each product's mirror, and HQ's GitHub tokens (as files in memory, never on the card).

**It is the only thing that pushes to GitHub.**

**How a push happens, in short:**

1. The agent's `hq step finish` writes a **bundle**: one file with the Step's commits.
2. HQ copies the bundle into the keeper's drop folder.
3. The keeper makes a fresh repository, fetches **the exact commit HQ named** from the bundle, and pushes it, fast-forward only.

**What it refuses:** any push to `main`; any push that is not fast-forward; any change to `.github/workflows/` (its tokens lack that permission, D48).

> [!TIP]
> **Why a bundle, not the workspace itself?** (D47)
>
> The workspace is agent-controlled. Its `.git/config` could redirect a push or run a command.
>
> A bundle is pure data: no config, no hooks come with it.

## 2.6.4 GitHub

**What it is.** External. It holds the product repositories, their pull requests, and **CI** (GitHub Actions).

**CI runs only two things:** Full Verification at the end of each Milestone, and the Release.

Agents cannot change the workflows (D48), so a CI result is **observed**, not claimed.
