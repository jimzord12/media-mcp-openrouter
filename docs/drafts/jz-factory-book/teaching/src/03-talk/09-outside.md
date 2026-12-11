# 3.9 Outside services, and the Shipyard

> 🏭 **Factory Floor**: how the factory builds and maintains projects.

## 3.9.1 Outside services

### The problem

No container holds a GitHub, Vercel or Doppler credential. Yet Steps need CI runs, deploys and secret checks.

### What it is

Every outside action is an `hq` request, checked and executed by HQ with a token scoped to that action:

| Request | Sent by | HQ does | Example |
|---|---|---|---|
| `hq ci run`, `hq ci wait` | Full Verification, the Release | Asks GitHub Actions for a run on an exact commit, and reports its result | CI runs on M2's final commit |
| `hq deploy wait` | The Release (Deploy, Log Watch) | Watches Vercel's deploy and logs | `skeleton` deploys to Vercel |
| `hq secret check <name>` | Pre-launch Check | Looks a product secret up in Vercel by **name**, never by value | Is each secret Finish Line needs set in Vercel? |
| `hq issue search` | The Manager, in Friction Triage | Returns only matching issue **numbers**, never their text | Is this friction already filed? |

*Full Verification and Deploy are machine Steps, so there HQ does the work itself; the exact wording is open (G3, I.2).*

### Good to know

The factory takes these services as they are: DDD calls that being a **conformist**. We adopt GitHub's model of a pull request; we do not translate it.

> [!WARNING]
> **Watch out: why issue numbers only?** Anyone can write an issue in a public repository.
>
> The Manager holds merge authority, so no stranger's text may reach it: a prompt hidden in an issue could steer it.

> [!EXAMPLE]
> Before `skeleton` goes live, the Pre-launch Check asks `hq secret check` for each secret Finish Line needs. HQ looks each one up in Vercel, by name.
>
> No secret's value ever reaches the container.

## 3.9.2 The Shipyard

### What it is

The factory's own build lives in a separate world (D46). Almost nothing crosses:

| Direction | What crosses |
|---|---|
| Floor → Shipyard | A **friction finding** (an agent's note that the factory itself got in its way, `hq friction`) → the Manager's Friction Triage, after each Release → a card → the owner swipes right → HQ files a GitHub issue in the factory's repository, in general terms, with no product details. While that repository is public, HQ holds each issue for the owner's tap first |
| Shipyard → Floor | A new factory package version → `jzf upgrade` → new pins, from the next Milestone |

### Good to know

DDD calls this **separate ways**: two areas that barely integrate, because integrating would cost more than it gives.

Each keeps its own Milestones, Tasks, Steps and Rounds.

> [!EXAMPLE]
> During M2, an agent notes with `hq friction` that a factory instruction got in its way.
>
> After `skeleton`'s Release, the Manager's Friction Triage turns it into a card; the owner swipes right, and HQ files it, in general terms, as an issue in the factory's repository. Nothing about Finish Line goes with it.
