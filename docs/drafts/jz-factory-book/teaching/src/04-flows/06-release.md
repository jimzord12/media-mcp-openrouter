# 4.6 A Release, then an owner fix request

> 🏭 **Factory Floor**: how the factory builds and maintains projects.

### The problem

Code that passes every test in previews can still fail in production: a missing secret, a migration, a provider setting.

And the owner may see something wrong that no test saw.

### The setting

Finish Line's first batch, `skeleton`, the walking skeleton (sign in with GitHub, list the user's repositories, deployed). Every Milestone is merged into `batch/skeleton`.

![The Release](diagrams/f4-release.svg)

### Who runs it

The Release has no Team lead and no work container. Its agent Steps are the Manager's; HQ runs the machine Steps.

### Step by step

1. **Release Candidate.** HQ runs CI on the batch branch's head (a machine Step). A red result creates a fix Milestone.
2. **Pre-launch Check.** The Manager checks that every secret and setting exists, *by name* (`hq secret check`), never by value.
3. **Merge and Tag.** The Manager runs `hq pr merge` for the batch into `main`…
4. …HQ merges and tags the release.
5. **`main` changed,** so Vercel's Git integration starts a production deploy.
6. **Vercel builds,** runs the database **migrations** (the scripts that change the database's tables) in the build, and deploys.
7. **Deploy** (a machine Step). HQ waits for that deploy and records it.
8. **Smoke Proof Walk** on the live version, on CI.
9. **Log Watch.** The Manager watches the live logs for a short while, and finishes `ok`.
10. **Release Report,** with the batch's **measurement record** (calendar time, allowance used, cost, every owner touch), and the "it's live" Pushover to the owner. The Git keeper commits the report onto the next batch's branch.
11. **Friction Triage.** The Manager turns the batch's **friction findings** (agents' notes about the factory itself, `hq friction`) into cards for the owner's **Review stack**, swiped yes or no in the Web App.

### Then: Next Batch

Next Batch, the Release's last Step, runs `hq next`: HQ starts the next planned batch's Manager.

With no batch planned, the project is **finished**: its control container stops.

### What it is not

***A failed Release is not rolled back.*** It rolls forward.

> [!WARNING]
> **Roll forward, not back.** If the smoke checks or the logs fail, the Release ends `failed`. The Manager opens a fix Milestone in the same batch, and the Release runs again from Readiness. Version 1's apps have no users yet, so this costs nothing. A Release that fails twice in one batch is a stuck run: HQ tells the owner.

> [!EXAMPLE]
> `skeleton` goes live. The owner's phone shows "it's live".
>
> The Release Report records the batch's calendar time, allowance used, cost and every owner touch. The friction finding filed during M2 becomes a card in the owner's Review stack.

## 4.6.1 The owner fix request

### The problem

The owner tries the live app and finds a bug. There must be one simple way back into the factory.

### Who takes it

The Manager of the latest released batch. It stays after its Next Batch Step only while a fix is open; after that, the next batch's Manager takes fix requests.

![An owner fix request](diagrams/f4-fix.svg)

### Step by step

1. **Next Batch waits.** After the walking skeleton only, this last Step of the Release waits up to 24 hours for **Looks good** or **Something's wrong**.
2. **The owner taps Something's wrong** (in Needs you, or on the "it's live" Pushover) and writes a few lines: "A parked project still shows as active."
3. **HQ prompts the Manager,** which waits for this event (`hq wait --for owner-request`).
4. **The Manager writes a fix Milestone** into the Milestone Map, with its criteria (through the Architect, `hq start architect --change`, if it touches the spec).
5. **It starts it:** `hq start milestone`.
6. **HQ starts a Team lead.**
7. **The fix Milestone runs the story of 4.5** and merges into the batch.
8. **The Release runs again,** from Readiness.
9. **"It's live",** again.
10. **Next Batch goes on.** It waited for the fix Release to end.

### What it is not

> [!WARNING]
> **A request that changes the product** is not a fix. The Manager raises a Blocker instead, and the owner decides.

### Good to know

> [!TIP]
> **Why wait 24 hours after the walking skeleton only.** The owner's demo is the only check of the real production sign-in. Every later batch builds on that base.

> [!NOTE]
> **Open (G7, G8).** What happens to a fix request that arrives after the next batch has started (G7). And whether a Release run again counts as a new run or a new Round (G8).

> [!EXAMPLE]
> The owner taps **Something's wrong**: "A parked project still shows as active."
>
> The Manager of the latest released batch writes a fix Milestone with that as its criterion. It merges into that batch's branch, and the Release runs again. "It's live", again; then Next Batch goes on.
