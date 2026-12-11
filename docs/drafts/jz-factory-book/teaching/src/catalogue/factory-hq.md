# C.1 Factory HQ

> 🏭 Component card · 🏠 the host · **Trusted** · chapter: [2.4.1](../02-components/04-host.md#241-factory-hq)

| | |
|---|---|
| **In one line** | The trusted program on the Pi's host that checks every request, executes what is allowed, records what happens and keeps time. Not an AI |
| **Lives** | The Pi's host, as a systemd service under its own user. Never in a container |
| **Trust** | Trusted, and root-equivalent (it controls Docker) |
| **Decisions** | D2, D17, D27, D30, D31, D33, D37, D47, D50, D52, D53, D58 |

## C.1.1 Responsibility

- Checks each request against the rules: the role, the Step's state, the caps, a free login slot, disk, memory and firewall checks, a pause.
- Executes what is allowed: starts and stops containers and agents, has the Git keeper push, merges pull requests, asks CI for runs, watches Vercel deploys.
- Derives the next Step from the Playbook graph and a Step's outcome, and counts every loop (D58).
- Keeps time: wakes agents after a usage limit, prompts an agent when the event it waits for happens, restores standing roles after a reboot (D17, D37).
- Guards `main`: checks it after every push or merge, pauses the project if it moved any other way (D53).
- Serves the Web App and its live stream; sends Pushover notices; pings the dead-man check.

## C.1.2 Data it owns

| Data | Where | Truth or cache |
|---|---|---|
| Current runtime state: containers, agents, leases, event interests | Its SQLite database | Truth, rebuilt from Docker and GitHub after a loss |
| Runtime events, 30 days | Its SQLite database | Truth, losable |
| Work records | Its SQLite database | **Cache** of the product repositories' `.factory/events/` |
| Owner input from the Web App, until consumed | Its SQLite database | Truth until an agent commits it |
| Agents' "last seen" | Memory only | Not kept |
| The factory's secrets, 24 hours | Memory | Copy of Doppler |

## C.1.3 Talks to

| With | Through | Direction |
|---|---|---|
| Agents | The mailbox (`/exchange/out` in, `/exchange/in` out), polled each second | Requests in, replies out |
| The owner's `jzf` | The host socket, checking the Linux user | Commands in |
| Herdr in each container | `docker exec <container> herdr …` | Starts panes, prompts, reads state |
| Docker | Its API and event stream | Creates, stops; observes |
| The Git keeper | Its drop folder | Bundles and fetch requests |
| GitHub, Vercel | Their APIs, with scoped tokens from Doppler | Pull requests, CI, deploys, secret names |
| Doppler | Read-only token | Reads the factory's secrets |
| Web App | WebSocket and JSON over Tailscale Serve | State out, owner actions in |
| Pushover, the dead-man check | HTTPS | Notices out, heartbeat out |

## C.1.4 Not to confuse with

- **The Manager**, which *decides* what to start. HQ only *executes*.
- **The Git keeper**, which holds the GitHub tokens and pushes. HQ asks it.
