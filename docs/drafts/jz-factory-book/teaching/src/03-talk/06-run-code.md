# 3.6 The Run and the code

> 🏭 **Factory Floor**: how the factory builds and maintains projects.

### The problem

A finished Step's work must reach GitHub, but no agent may hold a GitHub token.

And code must reach the containers, but the repositories are private.

### Code going out: a bundle, not a mount (D47)

![A finished Step's commit, from the container to GitHub](diagrams/c3-push.svg)

**How to read the diagram:** time runs from top to bottom; each numbered arrow is one step of the list below. An arrow that loops back to its own column is work done alone.

1. `hq step finish` commits only what the Step owns (its declared outputs and its own events file), catches up with the branch (`hq sync`, then a **rebase**: its new commits are replayed on top of the latest ones), and writes a **bundle**: one file holding the Step's commits.
2. It sends the request and the bundle through the mailbox.
3. HQ copies the bundle into the Git keeper's drop folder, naming the exact commit to push.
4. The keeper makes a fresh repository with its own settings, checks the bundle, and checks that the commit only moves the branch forward (fast-forward), on the branch HQ assigned to that Tab (the agent's own workspace, a Git worktree).
5. It pushes that **exact commit** to GitHub.
6. It tells HQ: pushed.
7. HQ replies to the agent: done, and what comes next.

### What it is not

**Not a mount.** The keeper never opens the container's folders. A bundle is pure data: no settings, hooks or links to other folders come with it.

### What can come back

| Result | The Step instance | Example |
|---|---|---|
| Pushed | Becomes **done** | Task 3's Code Writing is done |
| "Rebase needed" (the branch moved) | Stays **running**; the agent catches up and finishes again | Another Step's commit reached M2's branch first |
| GitHub unreachable | `waiting: external (push)`; HQ retries | GitHub is down for ten minutes |
| A change to `.github/workflows/` | `failed (workflow change)`: GitHub refuses it, by design (D48) | An agent edits Finish Line's CI file |

### Code coming in: the read-only mirror

The keeper holds a bare **mirror** (a copy of the repository's history, with no working files) of each product repository. It is mounted read-only in every container of that project as `origin`.

`hq sync` asks the keeper to fetch GitHub into the mirror; the agent then runs `git fetch origin`.

> [!EXAMPLE]
> The Implementer finishes Task 3's Code Writing. Its commit leaves M2's work container as a bundle, goes through the mailbox to HQ, then to the Git keeper, which pushes that exact commit to M2's branch on GitHub.
>
> The Referee, in the same container, then runs `hq sync` and `git fetch origin`, and sees the new commit.

## 3.6.1 Merges, `main`, and records with no agent

### What it is

Only HQ merges, through `hq pr merge`:

| Merge | From → into | When | Example |
|---|---|---|---|
| Plan Merge | `plan` → `main` | Planning's end | Finish Line's Approved Spec and Milestone Map reach `main` |
| Merge and Cleanup | `m/<id>` → `batch/<name>` | A Milestone's end | M2 joins the first batch, `skeleton` |
| Merge and Tag | `batch/<name>` → `main` | The Release | `skeleton` goes live |

After every push or merge, HQ checks that `main` points where its records say. If it moved any other way, HQ pauses the project and tells the owner.

### Good to know

**Records with no agent.** A few records have no agent to commit them: a Milestone's Records, a batch's pins, the Release Report. The Git keeper commits these itself, and only these: files under `.factory/`, never code, never on `main`.

> [!NOTE]
> **Not decided yet (G2, G10):** who records the finish of machine and owner Steps, and how facts HQ learns *at* finish (the tokens, read from the agent's transcript) can be in a commit made *before* HQ acts. Both are for slice 2.

> [!EXAMPLE]
> When M2 ends, HQ merges `m/2` into `batch/skeleton`, then checks `main`: it has not moved, as its records say.
>
> M2's Records ([1.8](../01-concepts/08-records.md)) are committed by the Git keeper itself.
