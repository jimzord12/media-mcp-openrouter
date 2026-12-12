# 3.2 Three doors into HQ

> 🏭 **Factory Floor**: how the factory builds and maintains projects.

### The problem

HQ holds the keys: Docker, the GitHub tokens through the Git keeper, the factory's secrets.

So *how* each caller reaches it decides what each caller can do.

![The three doors into Factory HQ](../diagrams/c3-doors.d2)

### How to read the diagram

- **Top:** the two kinds of caller, the agents and the owner.
- **Middle:** the three arrows into HQ are the three doors. Each label says how HQ knows who is calling.
- **Bottom:** the box holds HQ's own roads out. HQ starts these itself; nothing calls into HQ along them.

### What it is

There are exactly three doors, one per kind of caller:

| Door | Who uses it | How HQ knows who is calling | Example |
|---|---|---|---|
| 📮 **The mailbox** | Agents, with `hq`, from inside a container | By **which folder** the request is in | The Referee sends `hq step finish` from M2's work container |
| 🔌 **The host socket** | The owner, with `jzf`, on the Pi | By the **Linux user** on the socket: only the owner's admin user | The owner types `jzf pause` on the Pi |
| 🌐 **The Web App's API** | The owner, in a browser, over Tailscale | By Tailscale Serve's **identity header** (Tailscale adds who you are to each request), plus an `Origin` check | The owner answers the callback-address Blocker from the phone |

Each kind of caller has its own door (the owner has two, one per tool), and no door is shared.

### What it is not

- **Not a network path for agents.** An agent has no network path to HQ at all. A folder is its only door.
- **Not one tool with two modes.** `hq` does not even contain the owner's commands: an agent never sees `pause` or `brief approve` in its help. HQ would refuse them anyway, by where they came from.

### Good to know

Both command-line tools are thin entry points over **one shared library** (D63).

**HQ's own roads out** are not doors; HQ starts them:

- to **Herdr** (the terminal tool inside each container), by `docker exec` into a container: it reads each agent's state, and types prompts into panes;
- to **Docker**, through its socket: starts, stops, watches;
- to the **Git keeper**, through its drop folder: bundles in, results out;
- to **outside services** (GitHub, Vercel, Doppler, Pushover), with scoped tokens.

> [!WARNING]
> **Watch out: HQ knows the container, not the role.**
>
> The Interviewer, who reads the open web, writes into the same `out/` folder as the Manager.
>
> So HQ's role checks *inside* a container catch mistakes, not attacks.
>
> The gates that matter (merge, deploy) rest on facts HQ observes itself: CI's result and the exact commit, never an agent's word.

> [!TIP]
> **Why a folder?** The other options were a socket file per container, or a hole in the firewall to HQ's API (D31).
>
> With a folder, no network path from a container to the Pi exists at all, and HQ reads each request as a plain file it can check.

> [!EXAMPLE]
> Three moments of Finish Line's run, one per door:
>
> - the Referee finishes Task 3's Refereeing: the **mailbox**;
> - the owner answers the callback-address Blocker in the Web App: the **Web App's API**;
> - the owner, at the Pi, pauses the run with `jzf pause`: the **host socket**.
