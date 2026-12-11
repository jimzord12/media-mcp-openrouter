# 3.6 The Run and the code

> 🏭 **Factory Floor**: how the factory builds and maintains projects.

**The problem.** A finished Step's work must reach GitHub, but no agent may hold a GitHub token.

And code must reach the containers, but the repositories are private.

**Code going out: a bundle, not a mount (D47).**

![A finished Step's commit, from the container to GitHub](diagrams/c3-push.svg)

1. `hq step finish` commits only what the Step owns (its declared outputs and its own events file), catches up with the branch (`hq sync`, then a **rebase**: its new commits are replayed on top of the latest ones), and writes a **bundle**: one file holding the Step's commits.
2. It sends the request and the bundle through the mailbox.
3. HQ copies the bundle into the Git keeper's drop folder, naming the exact commit to push.
4. The keeper makes a fresh repository with its own settings, checks the bundle, and checks that the commit only moves the branch forward (fast-forward), on the branch HQ assigned to that Tab.
5. It pushes that **exact commit** to GitHub.
6. It tells HQ: pushed.
7. HQ replies to the agent: done, and what comes next.

A bundle is pure data: no settings, hooks or links to other folders come with it.

**What can come back:**

| Result | The Step instance |
|---|---|
| Pushed | Becomes **done** |
| "Rebase needed" (the branch moved) | Stays **running**; the agent catches up and finishes again |
| GitHub unreachable | `waiting: external (push)`; HQ retries |
| A change to `.github/workflows/` | `failed (workflow change)`: GitHub refuses it, by design (D48) |

**Code coming in: the read-only mirror.** The keeper holds a bare **mirror** of each product repository. It is mounted read-only in every container of that project as `origin`.

`hq sync` asks the keeper to fetch GitHub into the mirror; the agent then runs `git fetch origin`.

**Merges and `main`.** Only HQ merges, through `hq pr merge`:

| Merge | From → into | When |
|---|---|---|
| Plan Merge | `plan` → `main` | Planning's end |
| Merge and Cleanup | `m/<id>` → `batch/<name>` | A Milestone's end |
| Merge and Tag | `batch/<name>` → `main` | The Release |

After every push or merge, HQ checks that `main` points where its records say. If it moved any other way, HQ pauses the project and tells the owner.

**Records with no agent.** A few records have no agent to commit them: a Milestone's Records, a batch's pins, the Release Report. The Git keeper commits these itself, and only these: files under `.factory/`, never code, never on `main`.

> [!NOTE]
> **Not decided yet (G2, G10):** who records the finish of machine and owner Steps, and how facts HQ learns *at* finish (the tokens, read from the agent's transcript) can be in a commit made *before* HQ acts. Both are for slice 2.
