# 2.4 🏠 The host: the trusted middle

> 🏭 **Factory Floor**: how the factory builds and maintains projects.

The Pi's host is the operating system itself, outside every container.

Only trusted, factory-written software runs here.

![The host and its components](diagrams/host.svg)

## 2.4.1 Factory HQ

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

## 2.4.2 HQ's database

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

## 2.4.3 `jzf`, the owner's command-line tool

**What it is.** The owner's CLI. It runs only on the Pi's host, over SSH.

**Its commands:** `init`, `brief approve`, `pause`, `resume`, `abandon`, `secret set`, `setup verify`, `upgrade`, `away`, `report`, `status`, `doctor`, `adopt`.

**How it reaches HQ:** through the **host socket**, a Unix socket file on the host.

HQ checks *which Linux user* is calling. Only the owner's admin user is accepted.

No container can reach the socket.

**Example.** Going on holiday: `jzf away --until 2027-01-06` lists what will expire or reset by then, and quiets the daily Blocker reminders.

## 2.4.4 The Web App

**What it is.** The owner's live board, a static web page that HQ serves itself.

It reads only HQ's API, live through a WebSocket, and writes only through HQ.

**Three views:** **Pulse** (is it moving? does it need me?), **Needs you** (what must I do?), **Run map** (where exactly is it?).

**How the owner reaches it:** Tailscale, a private network between the owner's devices and the Pi.

Nothing is open to the internet.

> [!TIP]
> **Why not host the Web App on Vercel?** Weighed and set aside (D33).
>
> It would load while the Pi is off, but empty; and a compromised Vercel build would run its code on the owner's own device, inside the private network, as the owner.
