# 2.4 🏠 The host: the trusted middle

> 🏭 **Factory Floor**: how the factory builds and maintains projects.

### The problem

The containers are untrusted ([2.3](03-trust.md)). They may not push, deploy or start anything.

Something trusted must do those things for them, and for the owner.

That something lives on the Pi's **host**: the operating system itself, outside every container. Only trusted, factory-written software runs here.

![The host and its components](../diagrams/host.d2)

## 2.4.1 Factory HQ

### What it is

A program on the Pi's host, run as a system service (systemd, the Linux tool that keeps services running), under its own user.

Its job, in four verbs:

- **Checks** every request against the rules (may this role do this, now?).
- **Executes** what is allowed: starts and stops containers and agents, asks the Git keeper to push, merges pull requests, asks CI for a run.
- **Records** what happens: the run's state, built from events.
- **Keeps time:** wakes agents after a usage limit, a reboot, or when an event they wait for happens.

### What it is not

**Not an AI.** It uses no model and takes no product or technical decision.

It starts no agent on its own initiative: an agent asks, and HQ checks and acts.

### Good to know

- **The one thing only HQ can do: control Docker.** No container has the Docker socket (the door to Docker's controls), so no agent can start another agent by itself.
- When HQ says no, it **refuses with the reason** ("cap: 1 Milestone running"). It never queues the request for later.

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

> [!EXAMPLE]
> The Manager wants Milestone M2 to start. It cannot start a container. It asks: `hq start milestone M2`.
>
> HQ checks: is M1 finished? Is there a free login slot, enough disk and memory? Is the project paused?
>
> If all is well, HQ creates M2's work container and starts its Team lead in it. If not, HQ refuses with the reason.

## 2.4.2 HQ's database

### What it is

One SQLite file (libSQL) on the Pi. HQ is its only writer.

It holds:

| Holds | Kind | Lost if the SD card dies? | Example |
|---|---|---|---|
| What is running now: containers, agents, leases, the queue of event interests | Runtime state | Yes; HQ rebuilds it from Docker and GitHub | M2's work container is running, with the work login slot |
| What the machine did: container started, out of memory, start refused, usage limit… | Runtime events, kept 30 days | Yes, and that is accepted | "M2's work container started" |
| A copy of the work records, for fast queries | Cache | No: the truth is in Git; HQ rebuilds the cache | The state of each of Task 3's Step instances |
| What the owner wrote in the Web App, until an agent commits it | Owner input | Yes, if not yet consumed; the owner gives it again | The owner's answer to the Blocker about the GitHub App's callback address, until the Manager commits it |

### What it is not

**Not the truth about the work.** That is in Git, in the product repository ([2.6.1](06-git.md#261-the-product-repository)).

### Good to know

> [!NOTE]
> Two kinds of facts, two homes (D30). **Work records** (what the work produced) live in Git, in the product repository.
>
> **Runtime events** (what the machine is doing) live here. Chapter 5 tells the full story.

> [!EXAMPLE]
> Task 3's Code Writing finishes. The work record "step finished" goes into Finish Line's repository, in Git.
>
> "M2's work container started" is a fact about the machine, not the work. It stays in HQ's database for 30 days.

## 2.4.3 `jzf`, the owner's command-line tool

### What it is

The owner's CLI. It runs only on the Pi's host, over SSH.

Its commands: `init`, `brief approve`, `pause`, `resume`, `abandon`, `secret set`, `setup verify`, `upgrade`, `away`, `report`, `status`, `doctor`, `adopt`.

### What it is not

**Not for agents.** The agents have their own tool, `hq` ([2.5.5](05-containers.md#255-hq-the-agents-command-line-tool)), and neither tool contains the other's commands.

### Good to know

- **How it reaches HQ:** through the **host socket**, a Unix socket file on the host (a file that two programs on one machine use to talk).
- HQ checks *which Linux user* is calling. Only the owner's admin user is accepted.
- No container can reach the socket.

> [!EXAMPLE]
> Going on holiday: `jzf away --until 2027-01-06` lists what will expire or reset by then, and quiets the daily Blocker reminders.

## 2.4.4 The Web App

### What it is

The owner's live board, a static web page that HQ serves itself.

It reads only HQ's API, live through a WebSocket (a connection that stays open, so updates arrive at once), and writes only through HQ.

### What it is not

**Not on the internet.** The owner reaches it through Tailscale, a private network between the owner's devices and the Pi. Nothing is open to the internet.

### Good to know

**Three views:**

- **Pulse:** is it moving? does it need me?
- **Needs you:** what must I do?
- **Run map:** where exactly is it?

> [!TIP]
> **Why not host the Web App on Vercel?** Weighed and set aside (D33).
>
> It would load while the Pi is off, but empty; and a compromised Vercel build would run its code on the owner's own device, inside the private network, as the owner.

> [!EXAMPLE]
> On a walk, on mobile data, the owner opens Pulse on the phone, over Tailscale. It shows that M2 is moving: Task 3 is in Code Writing.
