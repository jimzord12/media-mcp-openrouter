# 2.5 📦 The containers: where the agents live

> 🏭 **Factory Floor**: how the factory builds and maintains projects.

### The problem

The agents install packages and run code from the internet ([2.3](03-trust.md)).

That code must not reach the Pi, the home network, the secrets, or the other agents' work.

So every AI agent runs inside a Docker **container**: a sealed box with its own files, its own processes and its own network rules.

![The two kinds of container](../diagrams/containers.d2)

## 2.5.1 The worker image

### What it is

The one pinned Docker image every worker container starts from. (An **image** is the template; a container is one running box made from it.)

It holds Herdr, Claude Code, Node, pnpm, Git and the factory package (with `hq`).

It also holds root-owned **managed settings**: the permission mode and the Stop hook (a check that runs each time an agent stops). No agent can edit them.

### What it is not

**Not a container.** Nothing runs in the image itself; every container is a fresh copy of it.

### Good to know

**Pinned** means: a Release Batch records the image's exact digest (its fingerprint), and keeps that image to the end of the batch (D52).

> [!EXAMPLE]
> Finish Line's control container and M2's work container both start from the same image. The `skeleton` batch records that image's digest, and keeps it until the batch is released.

## 2.5.2 Two kinds of container (D44)

### What it is

| | 🧠 Control container | 🔨 Work container |
|---|---|---|
| Name | `<project>-control`, for example `finish-line-control` | `<project>-m<id>`, for example `finish-line-m2` |
| How many | One per project | One per Milestone; version 1 runs one at a time |
| Who lives there | Interviewer, Architect, the Manager of each batch, and the Reviewers the Interviewer and the Architect start | The Team lead, its Engineers and the Reviewers it starts |
| Runs product code? | **Never**: it reads, plans and judges | Yes: installs packages, runs the code and tests |
| Created by | `jzf init` | HQ, on the Manager's `hq start milestone` |
| Memory, starting guess | About 1.5 to 2 GiB | About 4 GiB |
| Stopped when | The project is finished or abandoned | After its Milestone's Merge and Cleanup |

### Good to know

**Every container, of either kind, has:**

- its own **Herdr** server ([2.5.3](#253-herdr));
- its own **clone** of the product repository (its workspace);
- its own **mailbox** (`/exchange`, [2.5.6](#256-the-mailbox));
- its own **login slot** ([2.5.7](#257-login-slots)).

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

> [!EXAMPLE]
> Finish Line has one control container for its whole life. Its Manager plans the `skeleton` batch there.
>
> When the Manager starts M2, HQ creates M2's work container. After M2 is merged and cleaned up, that container is stopped and thrown away.

## 2.5.3 Herdr

### What it is

A terminal workspace manager. It keeps agent sessions alive and reports each agent's state: idle, working, blocked, done.

Its layout mirrors the factory: a **Tab** per Phase, Release Batch or Milestone, a **Pane** per agent.

### What it is not

**Not driven by the agents.** HQ drives it, from the host, with `docker exec <container> herdr …`.

The Manager and the Team lead never drive Herdr themselves. They ask HQ.

> [!EXAMPLE]
> The owner attaches for the interview: `docker exec -it finish-line-control herdr`, and types into the Interviewer's pane.

## 2.5.4 Claude Code: the engine

### What it is

The agent harness: the program that runs a model as an agent, in a Herdr pane.

### What it is not

**Not the model.** Claude Code runs a model; which model, and how hard it thinks, is set per role.

### Good to know

- Version 1 runs Claude Code only (D34); Codex can join later through the engines file.
- Each role's model and effort come from `.factory/engines.yaml` in the product repository ([2.6.1](06-git.md#261-the-product-repository)).

> [!TIP]
> **Why a pane per agent, not sub-agents?** Panes are visible to Herdr and HQ, survive a disconnect, and can run any engine.
>
> Sub-agents are invisible and tied to their parent's engine.

> [!EXAMPLE]
> Task 3's Implementer is one Claude Code session, in its own pane of M2's work container, with the model and effort that Finish Line's engines file sets for the Implementer.

## 2.5.5 `hq`, the agents' command-line tool

### What it is

The agents' CLI. Installed only in the worker image.

Its commands:

- the Step verbs: `step start`, `step finish`, `step wait`, `step fail`, `step skip`;
- the starts: `start milestone`, `start engineer`, `start reviewer`, `start architect`;
- requests for outside actions: `sync`, `pr`, `ci`, `deploy wait`, `blocker`, `finding`, `next`…

### What it is not

**It contains none of the owner's commands** (D63). An agent never even sees `pause` or `brief approve` in its help.

### Good to know

**`jzf` and `hq` are two thin entry points over one shared library.**

| | `jzf` | `hq` |
|---|---|---|
| Used by | The owner | Agents |
| Runs on | The Pi's host | Inside worker containers |
| Reaches HQ through | The host socket | The mailbox |
| HQ knows the caller by | The Linux user on the socket | The folder the request appears in |
| Example | `jzf pause` | `hq step finish --outcome green` |

> [!EXAMPLE]
> The Referee ends Refereeing Round 2 on Task 3 with `hq step finish --outcome green`. It could not pause Finish Line even if it tried: `hq` has no such command.

## 2.5.6 The mailbox

### What it is

Two folders per container, shared with the host:

- `/exchange/out`: the container writes its requests here.
- `/exchange/in`: HQ writes replies here. **Read-only** inside the container.

### What it is not

**Not a network connection.** There is **no network path** from a container to HQ. A folder is the only door.

### Good to know

HQ learns *who* is asking from *which folder* the request is in, never from what the request says.

> [!WARNING]
> **Watch out:** the container controls everything in `out/`. HQ reads it as **hostile input** (D47):
>
> no links followed, regular files only, size caps, strict request IDs, a schema check before anything else.

> [!EXAMPLE]
> The Referee runs `hq step finish --outcome green`.
>
> `hq` writes a request file into `out/`, with the Step's commit as a bundle (one file holding the commits) beside it.
>
> Within a second, HQ's poll finds it, checks it, acts, and writes the reply into `in/`. `hq` reads the reply and prints it.

## 2.5.7 Login slots

### What it is

A persistent volume (storage that outlives the container) that holds one Claude Code login's **credential file, and nothing else** (D49).

### Good to know

- **How many:** two for the whole Pi, one per kind of container, logged in once by the owner at Pi setup (D51).
- HQ never mounts one slot into two live containers.

> [!NOTE]
> Whether a login stays alive unattended for days is still to prove (spike S1).
>
> The tested fallback is a **headless token** (`claude setup-token`), kept in Doppler and handed over in memory only (D54).

> [!EXAMPLE]
> Finish Line's control container gets the control slot. M2's work container gets the work slot.
