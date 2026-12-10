---
chapter: 3
title: Components
status: agreed in outline
decisions: [D1, D2, D4, D17, D27, D30, D31, D32, D37, D38, D40, D44, D47, D50, D52, D63]
updated: 2026-12-10
---

# 3. Components

> 🏭 **Factory Floor**: how the factory builds and maintains projects.

## The problem

The first version of the factory was only instructions that agents read. It had no state anyone could query, no live view, and no reliable record of what happened. The parts need clear jobs and clear lines between them.

## How it works

New to the terms (Phase, Milestone, Manager, Team lead, Git keeper)? Read [the factory in one picture](01-vision.md#the-factory-in-one-picture) first; every term is also in the [glossary](glossary.md).

```mermaid
flowchart TB
    Owner["Owner: phone or browser"] -->|Tailscale| Web["Web App"]
    Owner -->|SSH, attaches for interviews: docker exec, herdr| C0
    Web <-->|WebSocket| HQ
    subgraph Pi["The Pi 5 (always on)"]
      HQ["Factory HQ (host, trusted, not AI): state, guards, API, Docker control"]
      HQ -->|starts, stops, docker exec herdr| C0["🧠 Control container (Herdr: Interviewer, Architect, Manager)"]
      HQ -->|starts, stops, docker exec herdr| C2["🔨 Work container: Milestone M1 (Herdr: Team lead, Engineers)"]
      C0 -->|hq via /exchange mailbox| HQ
      C2 -->|hq via /exchange mailbox| HQ
      HQ -->|per Step, per sync| Keeper["Git keeper (trusted container): mirrors + GitHub tokens"]
      HQ --> DB[("SQLite: runtime state")]
    end
    Keeper <-->|fetch, push| GH["GitHub: product repos, PRs, CI"]
    GH --> Deploy["Vercel + Neon"]
```

| # | Component | Lives | Responsible for |
|---|---|---|---|
| 1 | Software Product | Its own Git repository | The product's code, plus a `.factory/` folder: the project's choices, the engine config, the work records |
| 2 | Factory package (npm) | On the Pi, and in the worker image | The **Playbook** (the flow: Phases, Steps, briefs, prompts) and the **Company Protocol** (the roles and their separations), each its own folder (D64); the golden paths; the two CLIs, `jzf` for the owner and `hq` for agents (D63); Factory HQ; the Web App |
| 3 | Factory HQ | A trusted service on the Pi's host (systemd), never in a container | The factory's state, transitions and data; guards; the live event stream; serves the Web App; **the only part that controls Docker**: it starts and stops containers and agents when an agent asks and the rules allow (D27); keeps runtime events (D30); moves code through the Git keeper (D32, D38) |
| 4 | Worker containers | On the Pi, from one pinned image | Two kinds (D44): one 🧠 control container per project (`<project>-control`: the Interviewer, the Architect and each batch's Manager, who also runs the Release; they never run product code), and one 🔨 work container per Milestone (the Team lead and its Engineers, who install packages and run the code). Each has its own Herdr server, its own clone of the repository and its own `/exchange` folder; non-root, no Docker socket, internet only ([chapter 20](20-pi-infrastructure.md)) |
| 5 | Harness | Herdr + Claude Code inside each worker container (Codex after version 1) | Running and keeping agent sessions alive; reporting each agent's state |
| 6 | Git keeper | A long-running trusted container on the Pi | Each product's mirror; fetching for `hq sync`; pushing a finished Step's exact commit, taken from a bundle, never from a workspace, with tokens no agent can read (D32, D38, D40, D47) |
| 7 | Web App | Served by HQ, opened in any browser over Tailscale | Showing everything at a glance, live |

How they talk:

- **Agents to HQ:** the `hq` CLI, installed only in the worker image, through a **mailbox folder** (D31). `hq` writes a request file into its container's `/exchange/out` folder; HQ notices it, checks that this container may do this, acts, and writes a reply file into `/exchange/in`, which the container can only read (D47). HQ knows who asks from which folder the request is in, not from what the request says. No network path from a container to the Pi exists.
- **The owner to HQ:** the `jzf` CLI, on the Pi's host only, through HQ's host socket, which checks the caller's user ([chapter 6](06-reporting-and-enforcement.md)).
- **Two CLIs, one codebase (D63).** `jzf` and `hq` are thin entry points over one shared library and its types. `hq` does not contain the owner's commands at all, so an agent never sees `pause` or `brief approve` in its help; HQ would refuse them anyway, by where the request comes from.
- **HQ to Herdr:** `docker exec` into the container, running `herdr` commands and reading its events. HQ never shares one container's Herdr socket with another.
- **HQ to the Web App:** a WebSocket stream of events.
- **Steps to Git:** `hq step finish` commits inside the container; HQ pushes it through the Git keeper ([chapter 6](06-reporting-and-enforcement.md)).
- **HQ from Git:** HQ rebuilds its cache of work records from Git ([chapter 5](05-state-and-durability.md)), and through the mirror (D38) whenever a container asks for `hq sync`.

**Who drives the flow (D2, D27): agents decide, HQ executes.** The Manager and the Team leads decide what to start and when. They ask through `hq` (for example `hq start milestone M2`, or `hq start engineer implementer --task 3`), and HQ checks the request against the rules (the role may start this, the dependencies are met, the caps, a free login slot and the disk allow it), then creates the container or the pane. HQ makes no decision of its own. Later, HQ itself may start each Step's agent. The owner's controls (pause, resume, abandon; D50, [chapter 12](12-states.md)) sit above all of this: while a project is paused, HQ refuses every start.

**How a waiting agent learns something happened (D37).** The Manager sits in its own container while a Milestone builds for hours, and an agent cannot hold a command open that long. So an agent that must wait for an event (Task Cutting done, a pull request ready for Examination, a Blocker answered, a Milestone merged) runs `hq wait --for <event>`, which registers its interest with HQ and returns at once, and ends its turn. When that event is recorded, HQ prompts the agent's pane with it through Herdr, as it does after a usage limit (D17). HQ prompts an agent that exists; it decides nothing.

**After a reboot or a kill, HQ restores the standing roles (D37).** HQ recreates the control container of every project with an open Phase and the work container of every open Milestone, and restarts the roles that stand between Steps (the Manager, a Team lead, the Interviewer until its Setup List is done, the Architect while Planning is open) with one fixed prompt: run `hq status --mine`. That returns the role's resume pack, built from the work records, the Context Bank and the decision log. Like the wake after a usage limit, this is a clock-like restore, not a decision. A role's first start uses the same prompt: on a first start, `hq status --mine` returns the role's brief and its first ready Step.

## Why this and not something else

- **HQ outside the agents, not inside them.** HQ boxes and starts them, holds state and guards transitions, but Herdr and the engines run the agents. This keeps "no Factory Harness of our own" (D1).
- **An agent drives first (D2).** HQ driving the flow is more robust (it resumes by itself, the same input always gives the same next step), but it needs about one to two weeks of orchestration code. We start simple and move parts to HQ once they are proven.
- **Containers with HQ as the only starter (D27, 9 December 2026).** The book first had one Herdr server on the host, every agent a pane in a Workspace per Release Batch, and agents starting agents directly (D4). Unattended agents with full access to the Pi, and nothing to hold a cap, were what the owner's Pi research rejected. A control container per project and a work container per Milestone isolate Milestones and projects, and an agent that can reach neither Docker nor another container's Herdr cannot start anything HQ did not allow. One container per project was weighed: simpler, but Milestones would share credentials and files.
- **A mailbox, not an API (D31).** A socket file per container is faster but fails while HQ restarts; a firewall hole to HQ's API would let any code an agent runs reach HQ. Requests in a folder wait on disk for HQ.
- **One package.** The Playbook, CLI, HQ and Web App version together, so a project pins one version; each batch records its pins, and upgrades apply at Milestone boundaries (D52, [chapter 14](14-know-how.md)).

## Example

The Implementer for Task 3 finishes, inside Milestone M1's container. It runs `hq step finish`, which commits and drops a request and the Step's bundle in `/exchange/out`. HQ checks it, has the Git keeper push the commit, records the event, and replies "ok". Herdr reports the pane as idle, and the Web App shows Task 3 turning green within a few seconds.

## For visuals

- The diagram above, animated: a Step's event travelling from an agent pane to HQ, to Git and to the Web App.
