# 2. The entities

> 🏭 **Factory Floor**: how the factory builds and maintains projects.

## What this chapter is for

**The problem.** The factory has about twenty moving parts.

Without a picture of them, every other chapter reads like a list of strange names.

This chapter gives you that picture: what the parts are, where each one sits, and whom it trusts.

**What you will be able to do after it:**

- Name every part of the factory, and say in one line what it is for.
- Point at where each part lives: the Pi's host, a container, GitHub or the cloud.
- Say which parts are trusted, and why the line falls exactly there.
- Answer "who does this?" for any job in the factory.

**What it builds on.** Chapter 1: what the factory is for, the owner, and the units of work (Phase, Milestone, Task, Step).

**What it leaves for later.** *How* the parts talk (the messages, their shapes) is chapter 3.

*What happens over time* (init, a Task, a Release) is chapter 4.

**Reading time:** about 25 minutes, plus the quiz.

**Tip:** tap any diagram to open it full screen; tap again to close.

> [!NOTE]
> An **entity** here means one part of the system with its own job and its own data.
>
> A program (Factory HQ), a box (a container), a folder (the mailbox), a store (Doppler).
>
> The agents' **roles** (Manager, Team lead, …) are people-like actors *inside* some entities. They have their own chapter.

---

## 2.1 The whole map, in one picture

Start with the picture. Everything in this chapter is one box in it.

```mermaid
flowchart TB
    Owner(["👤 Owner: phone or laptop"])

    subgraph Cloud["☁️ The cloud (external)"]
      GH["GitHub: product repos, pull requests, CI"]
      Doppler["Doppler: the factory's secrets"]
      Vercel["Vercel + Neon: the products, live"]
      Push["Pushover: notifications"]
      DMS["Dead-man check"]
    end

    subgraph Pi["🍓 The Raspberry Pi"]
      subgraph Host["🏠 The host (trusted)"]
        jzf["jzf: the owner's CLI"]
        HQ["Factory HQ"]
        DB[("HQ's database")]
        Web["Web App (served by HQ)"]
      end
      Keeper["🔐 Git keeper (trusted container) + mirrors"]
      subgraph Boxes["📦 Worker containers (untrusted)"]
        Ctl["🧠 Control container: Interviewer, Architect, Manager"]
        Work["🔨 Work container: Team lead, Engineers"]
      end
    end

    Owner -->|"SSH"| jzf
    Owner -->|"Tailscale"| Web
    jzf -->|"host socket"| HQ
    Ctl -->|"hq, mailbox"| HQ
    Work -->|"hq, mailbox"| HQ
    HQ --- DB
    HQ -->|"start, stop, prompt"| Ctl
    HQ -->|"start, stop, prompt"| Work
    HQ -->|"bundles"| Keeper
    Keeper <-->|"fetch, push"| GH
    HQ --> Doppler
    HQ --> Push
    HQ --> DMS
    GH -->|"deploys main"| Vercel
```

Read it from the middle.

- **Factory HQ** sits in the middle. Almost every line touches it.
- The **worker containers** are where the AI agents live. They only ever talk to HQ.
- The **Git keeper** is the only thing that talks Git with GitHub.
- The **owner** reaches the Pi in two ways: SSH for commands, Tailscale for the Web App.

We will walk the map in five areas:

| Area | Trust | Entities |
|---|---|---|
| 🏠 The host | Trusted | Factory HQ, HQ's database, `jzf`, the host socket, the Web App |
| 📦 The containers | Untrusted | The worker image, the control container, the work container, Herdr, Claude Code, `hq`, the mailbox, the login slots |
| 🔐 The Git side | Trusted keeper, external GitHub | The Git keeper, the mirror, the product repository, GitHub |
| ☁️ The cloud | External | Doppler, Vercel and Neon, Pushover, Tailscale, the dead-man check |
| 📚 The know-how | Data, not code that runs | The factory package, the Playbook, the Company Protocol, the golden path and its template |

> [!TIP]
> **The one sentence to remember:** *agents decide, HQ executes, the Git keeper pushes.*
>
> If you can explain that sentence, you understand half of this chapter.

---

## 2.2 Trust: the line that shapes everything

Before the parts, the rule that placed them.

**The problem.** The agents run code from the internet, unattended, for days.

One bad npm package, or one agent steered by text it read, could do anything its box allows.

So the design asks of every part: *if this part were hostile, what could it reach?*

```mermaid
flowchart TB
    subgraph T["Trusted: written by us, holds the keys"]
      HQ["Factory HQ"]
      K["Git keeper"]
      J["jzf"]
    end
    subgraph U["Untrusted: runs code from the internet"]
      C["Worker containers and everything inside them"]
    end
    subgraph E["External: someone else's service"]
      S["GitHub, Doppler, Vercel, Neon, Pushover, Tailscale"]
    end
    C -->|"requests only, through the mailbox"| HQ
    HQ -->|"checks, then acts"| K
    HQ --> S
    K --> S
```

Three levels:

| Level | Means | Example |
|---|---|---|
| **Trusted** | Code we wrote and control. It holds credentials | Factory HQ, the Git keeper |
| **Untrusted** | May run anything. Holds no credential worth stealing, except its own Claude login | A work container running `pnpm install` |
| **External** | A service on the internet, reached with a scoped token | GitHub, Vercel |

The consequence, in one line each:

- An untrusted container holds **no GitHub token, no Doppler token, no product secret**.
- So it cannot push, deploy or read a secret **by itself**. It can only *ask* HQ.
- HQ checks each request against the rules, then acts with **its own** scoped token.

> [!WARNING]
> **Watch out: "trusted" is about the box, not the agent.**
>
> The Manager is a careful role, but it lives in an untrusted container.
>
> The Interviewer in the same container reads the open web.
>
> So HQ treats a request from the control container as a *claim*, never as proof.

> [!TIP]
> **Why not just give each container a GitHub token?** It was weighed (D32).
>
> Simpler, but any package an agent installs could steal the token and push anything.
>
> Git hooks would not stop it: `git push --no-verify` skips them.

---

## 2.3 🏠 The host: the trusted middle

The Pi's host is the operating system itself, outside every container.

Only trusted, factory-written software runs here.

```mermaid
flowchart TB
    Owner(["👤 Owner"]) -->|"SSH"| jzf["jzf"]
    jzf -->|"host socket"| HQ["Factory HQ"]
    Owner -->|"browser, Tailscale"| Web["Web App"]
    Web <-->|"WebSocket"| HQ
    HQ --- DB[("HQ's database")]
```

### Factory HQ

**What it is.** A program on the Pi's host, run as a system service (systemd), under its own user.

It is **not an AI**. It uses no model and takes no product or technical decision.

**Its job, in four verbs:**

- **Checks** every request against the rules (may this role do this, now?).
- **Executes** what is allowed: starts and stops containers and agents, asks the Git keeper to push, merges pull requests, asks CI for a run.
- **Records** what happens: the run's state, built from events.
- **Keeps time:** wakes agents after a usage limit, a reboot, or when an event they wait for happens.

**The one thing only HQ can do:** control Docker.

No container has the Docker socket, so no agent can start another agent by itself.

**Example.** The Manager wants Milestone M2 to start.

It cannot start a container. It asks: `hq start milestone M2`.

HQ checks: is M1 finished? Is there a free login slot, enough disk and memory? Is the project paused?

If all is well, HQ creates M2's work container and starts its Team lead in it.

If not, HQ **refuses with the reason** ("cap: 1 Milestone running"). It never queues.

> [!TIP]
> **Why is HQ not an AI that drives the flow?** D2: an agent (the Manager) decides *now*; HQ may drive *later*.
>
> An HQ that drives is more robust, but costs weeks of orchestration code.
>
> So HQ starts no agent on its own. Two exceptions, both clock-like, not decisions:
>
> waking agents after a usage limit (D17), and restoring standing roles after a reboot (D37).

> [!WARNING]
> **Watch out:** HQ is **root-equivalent**, because it controls Docker.
>
> That is why it treats everything a container writes as hostile input (D47),
>
> and why its own npm dependencies are few and pinned.

### HQ's database

**What it is.** One SQLite file (libSQL) on the Pi. HQ is its only writer.

**What it holds:**

| Holds | Kind | Lost if the SD card dies? |
|---|---|---|
| What is running now: containers, agents, leases, the queue of event interests | Runtime state | Yes; HQ rebuilds it from Docker and GitHub |
| What the machine did: container started, out of memory, start refused, usage limit… | Runtime events, kept 30 days | Yes, and that is accepted |
| A copy of the work records, for fast queries | Cache | No: the truth is in Git; HQ rebuilds the cache |
| What the owner wrote in the Web App, until an agent commits it | Owner input | Yes, if not yet consumed; the owner gives it again |

> [!NOTE]
> Two kinds of facts, two homes (D30). **Work records** (what the work produced) live in Git, in the product repository.
>
> **Runtime events** (what the machine is doing) live here. Chapter 5 tells the full story.

### `jzf`, the owner's command-line tool

**What it is.** The owner's CLI. It runs only on the Pi's host, over SSH.

**Its commands:** `init`, `brief approve`, `pause`, `resume`, `abandon`, `secret set`, `setup verify`, `upgrade`, `away`, `report`, `status`, `doctor`, `adopt`.

**How it reaches HQ:** through the **host socket**, a Unix socket file on the host.

HQ checks *which Linux user* is calling. Only the owner's admin user is accepted.

No container can reach the socket.

**Example.** Going on holiday: `jzf away --until 2027-01-06` lists what will expire or reset by then, and quiets the daily Blocker reminders.

### The Web App

**What it is.** The owner's live board, a static web page that HQ serves itself.

It reads only HQ's API, live through a WebSocket, and writes only through HQ.

**Three views:** **Pulse** (is it moving? does it need me?), **Needs you** (what must I do?), **Run map** (where exactly is it?).

**How the owner reaches it:** Tailscale, a private network between the owner's devices and the Pi.

Nothing is open to the internet.

> [!TIP]
> **Why not host the Web App on Vercel?** Weighed and set aside (D33).
>
> It would load while the Pi is off, but empty; and a compromised Vercel build would run its code on the owner's own device, inside the private network, as the owner.

---

## 2.4 📦 The containers: where the agents live

Every AI agent runs inside a Docker container.

A container is a sealed box: its own files, its own processes, its own network rules.

```mermaid
flowchart TB
    Img["Worker image (one, pinned)"] -->|"every container starts from it"| Ctl
    Img --> Work
    subgraph Ctl["🧠 Control container: finish-line-control"]
      direction LR
      H1["Herdr"] --> P1["Interviewer"]
      H1 --> P2["Architect"]
      H1 --> P3["Manager"]
    end
    subgraph Work["🔨 Work container: finish-line-m2"]
      direction LR
      H2["Herdr"] --> Q1["Team lead"]
      H2 --> Q2["Implementer"]
      H2 --> Q3["Tester"]
      H2 --> Q4["Referee"]
    end
    Ctl -->|"/exchange mailbox"| HQ["Factory HQ"]
    Work -->|"/exchange mailbox"| HQ
```

### The worker image

**What it is.** The one pinned Docker image every worker container starts from.

**It holds:** Herdr, Claude Code, Node, pnpm, Git and the factory package (with `hq`).

It also holds root-owned **managed settings**: the permission mode and the Stop hook. No agent can edit them.

**Pinned** means: a Release Batch records the image's exact digest, and keeps that image to the end of the batch (D52).

### Two kinds of container (D44)

| | 🧠 Control container | 🔨 Work container |
|---|---|---|
| Name | `<project>-control`, for example `finish-line-control` | `<project>-m<id>`, for example `finish-line-m2` |
| How many | One per project | One per Milestone; version 1 runs one at a time |
| Who lives there | Interviewer, Architect, the Manager of each batch, and the Reviewers the Interviewer and the Architect start | The Team lead, its Engineers and the Reviewers it starts |
| Runs product code? | **Never**: it reads, plans and judges | Yes: installs packages, runs the code and tests |
| Created by | `jzf init` | HQ, on the Manager's `hq start milestone` |
| Memory, starting guess | About 1.5 to 2 GiB | About 4 GiB |
| Stopped when | The project is finished or abandoned | After its Milestone's Merge and Cleanup |

**Every container, of either kind, has:**

- its own **Herdr** server;
- its own **clone** of the product repository (its workspace);
- its own **mailbox** (`/exchange`);
- its own **login slot**.

**And every container is boxed in:** non-root, no Docker socket, no privileged mode, all Linux capabilities dropped, memory and CPU limits, and a firewall that lets it reach **the public internet only**: not the Pi, not the home network, not the other containers.

> [!TIP]
> **Why split them in two?** The roles that *judge* (the Manager examining a Milestone) should never sit beside the code they judge.
>
> A package installed in a Milestone could otherwise tamper with the Manager's files.
>
> One container per Milestone also means a messy Milestone is thrown away whole.

> [!WARNING]
> **Watch out: inside one container there are no walls.**
>
> Agents in one container share files, processes and the login. They are one trust domain.
>
> That is why no deploy secret ever enters any container.

### Herdr

**What it is.** A terminal workspace manager. It keeps agent sessions alive and reports each agent's state: idle, working, blocked, done.

Its layout mirrors the factory: a **Tab** per Phase, Release Batch or Milestone, a **Pane** per agent.

**Who drives it:** HQ only, from the host, with `docker exec <container> herdr …`.

The Manager and the Team lead never drive Herdr themselves. They ask HQ.

**Example.** The owner attaches for the interview: `docker exec -it finish-line-control herdr`, and types into the Interviewer's pane.

### Claude Code: the engine

**What it is.** The agent harness: the program that runs a model as an agent, in a Herdr pane.

Version 1 runs Claude Code only (D34); Codex can join later through the engines file.

Each role's model and effort come from `.factory/engines.yaml` in the product repository.

> [!TIP]
> **Why a pane per agent, not sub-agents?** Panes are visible to Herdr and HQ, survive a disconnect, and can run any engine.
>
> Sub-agents are invisible and tied to their parent's engine.

### `hq`, the agents' command-line tool

**What it is.** The agents' CLI. Installed only in the worker image.

**Its commands** are the Step verbs (`step start`, `step finish`, `step wait`, `step fail`, `step skip`), the starts (`start milestone`, `start engineer`, `start reviewer`, `start architect`), and requests for outside actions (`sync`, `pr`, `ci`, `deploy wait`, `blocker`, `finding`, `next`…).

**It contains none of the owner's commands** (D63). An agent never even sees `pause` or `brief approve` in its help.

**`jzf` and `hq` are two thin entry points over one shared library.**

| | `jzf` | `hq` |
|---|---|---|
| Used by | The owner | Agents |
| Runs on | The Pi's host | Inside worker containers |
| Reaches HQ through | The host socket | The mailbox |
| HQ knows the caller by | The Linux user on the socket | The folder the request appears in |

### The mailbox

**What it is.** Two folders per container, shared with the host:

- `/exchange/out`: the container writes its requests here.
- `/exchange/in`: HQ writes replies here. **Read-only** inside the container.

**Why it matters:** there is **no network path** from a container to HQ. A folder is the only door.

HQ learns *who* is asking from *which folder* the request is in, never from what the request says.

**Example.** The Implementer runs `hq step finish --outcome done`.

`hq` writes a request file into `out/`, with the Step's commit as a bundle beside it.

Within a second, HQ's poll finds it, checks it, acts, and writes the reply into `in/`.

`hq` reads the reply and prints it.

> [!WARNING]
> **Watch out:** the container controls everything in `out/`. HQ reads it as **hostile input** (D47):
>
> no links followed, regular files only, size caps, strict request IDs, a schema check before anything else.

### Login slots

**What it is.** A persistent volume that holds one Claude Code login's **credential file, and nothing else** (D49).

**How many:** two for the whole Pi, one per kind of container, logged in once by the owner at Pi setup (D51).

**Example.** The control container gets the control slot. M2's work container gets the work slot.

HQ never mounts one slot into two live containers.

> [!NOTE]
> Whether a login stays alive unattended for days is still to prove (spike S1).
>
> The tested fallback is a **headless token** (`claude setup-token`), kept in Doppler and handed over in memory only (D54).

---

## 2.5 🔐 The Git side: how code gets in and out

The product's code lives on GitHub, in a **private** repository.

Containers cannot reach GitHub with any credential. So how does code get in and out?

```mermaid
flowchart TB
    GH["GitHub: the product repository"] <-->|"fetch, push (keeper's token)"| K["🔐 Git keeper"]
    K --- M[("Mirror: bare copy")]
    M -->|"mounted read-only as origin"| C["📦 Container workspace"]
    C -->|"bundle, through the mailbox"| HQ["Factory HQ"]
    HQ -->|"drop folder"| K
```

### The product repository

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

### The mirror

**What it is.** A trusted bare copy of the product repository, kept by the Git keeper on the Pi.

**How containers use it:** it is mounted **read-only** in every container of that project, as the `origin` remote.

A new container clones from it, with no credential needed.

`hq sync` asks the keeper to refresh it from GitHub; the agent then runs `git fetch origin`.

### The Git keeper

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

### GitHub

**What it is.** External. It holds the product repositories, their pull requests, and **CI** (GitHub Actions).

**CI runs only two things:** Full Verification at the end of each Milestone, and the Release.

Agents cannot change the workflows (D48), so a CI result is **observed**, not claimed.

---

## 2.6 ☁️ The cloud: services the factory uses

```mermaid
flowchart TB
    HQ["Factory HQ"] -->|"read-only token"| D["Doppler: the factory's secrets"]
    HQ -->|"Vercel token"| V["Vercel + Neon: the products"]
    HQ -->|"API keys"| P["Pushover: owner's phone"]
    HQ -->|"ping every 5 min"| DM["Dead-man check"]
    Phone(["👤 Owner's phone"]) -->|"Tailscale"| HQ
```

| Entity | Its job | Who talks to it | Example |
|---|---|---|---|
| **Doppler** | The vault for the factory's *own* secrets: HQ's GitHub tokens, its Vercel token, Pushover's keys, the dead-man address, the headless token | HQ only, read-only, cached 24 hours | A token expires; the owner replaces it in Doppler from the phone |
| **Vercel + Neon** | Host and database of the *products*. Each product's secrets live in its own Vercel project | Vercel's Git integration deploys `main`; HQ watches deploys and checks secrets by name | Finish Line's database URL lives in its Vercel project, never in a container |
| **Pushover** | Notifications to the owner's phone. Two kinds: "needs you" and "it's live" | HQ | "Finish Line needs you: 1 decision" |
| **Tailscale** | The private network between the owner's devices and the Pi. Its *Serve* feature adds the caller's identity to each request | The owner's phone, the Pi | The owner opens Pulse on a walk, on mobile data |
| **Dead-man check** | An outside heartbeat service. If HQ goes quiet for 30 minutes, *it* alerts the owner | HQ pings it every 5 minutes | A power cut: the Pi never comes back, and the owner still hears about it |

> [!WARNING]
> **Watch out: two kinds of secret, two homes** (D35, narrowed by D40).
>
> The **factory's** secrets are in Doppler. Each **product's** secrets are in its Vercel project.
>
> Neither kind ever enters a worker container.

> [!TIP]
> **Why a dead-man check?** Every notice comes from HQ. A dead HQ is silent, and silence looks like progress.

---

## 2.7 📚 The know-how: what agents read

These entities run nothing by themselves. They are **files** that tell agents what to do and how.

HQ reads them and assembles, for each Step, a **context pack** for the agent.

```mermaid
flowchart TB
    subgraph Pkg["The factory package (one version)"]
      Pr["Company Protocol: who is who"]
      Pb["Playbook: what happens, Step by Step"]
      GP["Golden path: template, guides, Provider Notes"]
      Sk["Skills"]
    end
    Proj["The product's .factory/ and spec"]
    Pr --> Pack["Context pack for one Step"]
    Pb --> Pack
    GP --> Pack
    Sk --> Pack
    Proj --> Pack
    Pack --> Agent["The agent"]
```

| Entity | What it holds | Lives | Example |
|---|---|---|---|
| **Factory package** | Everything below, plus HQ, both CLIs and the Web App, versioned together | npm; on the Pi and in the worker image | `jzf upgrade` installs a new version; it applies from the next Milestone |
| **Company Protocol** | The roles, what each may do, and the separations between them | `protocols/company/` | "The Tester never sees the code"; "the Manager examines the Team lead's work" |
| **Playbook** | Every Phase, Stage and Step: who does it, its inputs and outputs, its allowed outcomes. HQ reads it as a graph to know which Step comes next | `playbooks/default/` | After Refereeing ends `red-tester`, the graph says: Refereeing Fixes by the Tester |
| **Golden path** | The one proven stack, with its **project template** (forked from blur-stack), conventions and Provider Notes | `golden-paths/next-hono/`, with its own version | Every product starts as Next.js + Hono + Drizzle + Better Auth on Vercel and Neon |

> [!TIP]
> **Protocol versus Playbook, in a kitchen** (D64).
>
> The protocol is the **brigade**: the head chef approves every dish; a line cook never approves their own.
>
> The Playbook is the **recipe book**: burger, prep, grill, the chef checks, plate.
>
> A new cuisine is a new Playbook with the same brigade.

> [!WARNING]
> **Watch out:** the safety guarantees are **not** in these files.
>
> Only the Git keeper pushes, agents hold no secret, agents cannot change CI, `main` is guarded: **HQ enforces all of these**.
>
> So swapping the protocol or the Playbook can never remove them.

---

## 2.8 One job, followed through the map

Let's follow one real job through every area, to see the entities work together.

**The job:** the Implementer of Finish Line's Task 3 has written the code. It finishes its Step.

```mermaid
sequenceDiagram
    participant I as Implementer (work container)
    participant MB as Mailbox
    participant HQ as Factory HQ
    participant K as Git keeper
    participant GH as GitHub
    participant W as Web App
    I->>I: hq step finish: commit, write bundle
    I->>MB: request + bundle into out/
    HQ->>MB: poll finds it (within 1 s)
    HQ->>HQ: check: right pane, right Step, running?
    HQ->>K: bundle into the drop folder
    K->>GH: push the exact commit to m/2
    HQ->>HQ: record step.finished, derive the next Step
    HQ->>MB: reply into in/: ok, next is Refereeing
    HQ-->>W: live event: Task 3 Code Writing is done
```

Which areas did it cross?

- 📦 **Container:** the Implementer, `hq`, the mailbox.
- 🏠 **Host:** HQ, its database, the Web App.
- 🔐 **Git side:** the Git keeper, the mirror, GitHub.
- 📚 **Know-how:** HQ read the Playbook to know what comes next.

And who held a credential? Only the Git keeper. The agent pushed without ever holding a token.

---

## Summary: the page to reread in month four

**The map.**

- 🏠 **Host (trusted):** **Factory HQ** checks, executes, records and keeps time. It is not an AI. Only it controls Docker. **`jzf`** is the owner's CLI, through the host socket. HQ serves the **Web App**.
- 📦 **Containers (untrusted):** one 🧠 **control** container per project (Interviewer, Architect, Manager; never runs product code) and one 🔨 **work** container per Milestone (Team lead, Engineers). Each has its own Herdr, clone, mailbox and login slot. Internet only.
- 🔐 **Git side:** the **Git keeper** is the only thing that pushes. It holds the **mirrors** and HQ's GitHub tokens. Work goes out as a bundle; code comes in through the read-only mirror.
- ☁️ **Cloud:** **Doppler** (the factory's secrets), **Vercel + Neon** (the products and their secrets), **Pushover**, **Tailscale**, the **dead-man check**.
- 📚 **Know-how:** the **factory package** holds the **Company Protocol** (who), the **Playbook** (what, Step by Step) and the **golden path** (how to build). HQ turns them into one context pack per Step.

**The rules behind the map.**

- Agents decide, HQ executes, the Git keeper pushes.
- No container holds a GitHub token, a Doppler token or a product secret.
- A container talks only to HQ, only through its mailbox, and HQ knows it by its folder.
- `jzf` is the owner's, `hq` is the agents'; neither contains the other's commands.
- The truth about the **work** is in Git; the truth about the **machine** is in HQ's database.
- The safety guarantees live in HQ, not in the Playbook or the protocol.

---

## Quiz

{{#quiz 02-entities.quiz.toml}}

---

## Exercise: fix the entity card

Each entity in the catalogue has a card like the one below.

This card for the Git keeper has **four mistakes**. Find them and fix them.

Use only what this chapter says.

```yaml
entity: git-keeper
responsibility: Pushes finished Steps to GitHub, and fetches GitHub into the mirrors
lives: a work container, one per Milestone
trust: untrusted
owns:
  - the product mirrors
  - HQ's GitHub tokens, stored on the SD card
talks_to:
  - HQ: through the drop folder (bundles in)
  - GitHub: fetch and push
  - containers: mounts each container's workspace to read its commits
```

<details>
<summary>Show the answer</summary>

```yaml
entity: git-keeper
responsibility: Pushes finished Steps to GitHub, and fetches GitHub into the mirrors
lives: its own long-running container on the Pi, from its own image   # 1. not a work container
trust: trusted                                                         # 2. it holds the tokens
owns:
  - the product mirrors
  - HQ's GitHub tokens, as files in memory, never on the card          # 3. never on the SD card
talks_to:
  - HQ: through the drop folder (bundles in)
  - GitHub: fetch and push
  - containers: none directly; they read its mirror, mounted read-only # 4. it never mounts a workspace (D47)
```

</details>
