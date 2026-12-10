# 2.5 📦 The containers: where the agents live

> 🏭 **Factory Floor**: how the factory builds and maintains projects.

Every AI agent runs inside a Docker container.

A container is a sealed box: its own files, its own processes, its own network rules.

![The two kinds of container](diagrams/containers.svg)

## 2.5.1 The worker image

**What it is.** The one pinned Docker image every worker container starts from.

**It holds:** Herdr, Claude Code, Node, pnpm, Git and the factory package (with `hq`).

It also holds root-owned **managed settings**: the permission mode and the Stop hook. No agent can edit them.

**Pinned** means: a Release Batch records the image's exact digest, and keeps that image to the end of the batch (D52).

## 2.5.2 Two kinds of container (D44)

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

## 2.5.3 Herdr

**What it is.** A terminal workspace manager. It keeps agent sessions alive and reports each agent's state: idle, working, blocked, done.

Its layout mirrors the factory: a **Tab** per Phase, Release Batch or Milestone, a **Pane** per agent.

**Who drives it:** HQ only, from the host, with `docker exec <container> herdr …`.

The Manager and the Team lead never drive Herdr themselves. They ask HQ.

**Example.** The owner attaches for the interview: `docker exec -it finish-line-control herdr`, and types into the Interviewer's pane.

## 2.5.4 Claude Code: the engine

**What it is.** The agent harness: the program that runs a model as an agent, in a Herdr pane.

Version 1 runs Claude Code only (D34); Codex can join later through the engines file.

Each role's model and effort come from `.factory/engines.yaml` in the product repository.

> [!TIP]
> **Why a pane per agent, not sub-agents?** Panes are visible to Herdr and HQ, survive a disconnect, and can run any engine.
>
> Sub-agents are invisible and tied to their parent's engine.

## 2.5.5 `hq`, the agents' command-line tool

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

## 2.5.6 The mailbox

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

## 2.5.7 Login slots

**What it is.** A persistent volume that holds one Claude Code login's **credential file, and nothing else** (D49).

**How many:** two for the whole Pi, one per kind of container, logged in once by the owner at Pi setup (D51).

**Example.** The control container gets the control slot. M2's work container gets the work slot.

HQ never mounts one slot into two live containers.

> [!NOTE]
> Whether a login stays alive unattended for days is still to prove (spike S1).
>
> The tested fallback is a **headless token** (`claude setup-token`), kept in Doppler and handed over in memory only (D54).
