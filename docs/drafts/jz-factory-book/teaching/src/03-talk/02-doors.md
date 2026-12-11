# 3.2 Three doors into HQ

> 🏭 **Factory Floor**: how the factory builds and maintains projects.

**The problem.** HQ holds the keys: Docker, the GitHub tokens through the Git keeper, the factory's secrets.

So *how* each caller reaches it decides what each caller can do.

There are exactly three doors, one per kind of caller:

![The three doors into Factory HQ](diagrams/c3-doors.svg)

| Door | Who uses it | How HQ knows who is calling |
|---|---|---|
| 📮 **The mailbox** | Agents, with `hq`, from inside a container | By **which folder** the request is in |
| 🔌 **The host socket** | The owner, with `jzf`, on the Pi | By the **Linux user** on the socket: only the owner's admin user |
| 🌐 **The Web App's API** | The owner, in a browser, over Tailscale | By Tailscale Serve's **identity header** (Tailscale adds who you are to each request), plus an `Origin` check |

Each kind of caller has its own door (the owner has two, one per tool), and no door is shared.

- An agent has no network path to HQ at all. A folder is its only door.
- `hq` does not even contain the owner's commands: an agent never sees `pause` or `brief approve` in its help. HQ would refuse them anyway, by where they came from.
- Both CLIs are thin entry points over **one shared library** (D63).

**HQ's own roads out** are not doors; HQ starts them:

- to **Herdr**, by `docker exec` into a container (it reads each agent's state, and types prompts into panes);
- to **Docker**, through its socket (starts, stops, watches);
- to the **Git keeper**, through its drop folder (bundles in, results out);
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
