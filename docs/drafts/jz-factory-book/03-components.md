---
chapter: 3
title: Components
status: agreed in outline
decisions: [D2, D3, D23]
updated: 2026-12-09
---

# 3. Components

## The problem

The first version of the factory was only instructions that agents read. It had no state anyone could query, no live view, and no reliable record of what happened. The parts need clear jobs and clear lines between them.

## How it works

```mermaid
flowchart TB
    Owner["Owner: phone or browser"] -->|views| Web["Web App"]
    Owner -->|attaches for interviews| Herdr
    Web <-->|WebSocket| HQ["Factory HQ: state, transitions, events, guards, API"]
    subgraph Box["The machine (for example a Pi 5)"]
      HQ
      Herdr["Herdr server"] --- Agents["Agents: Claude Code or Codex, one per pane"]
      Agents -->|jzf CLI| HQ
      Herdr -->|socket events: agent state| HQ
      Agents -->|commit and push per Step| Repo["Product repo + .factory/"]
      HQ -->|reads| Repo
    end
    Repo --> GH["GitHub: code, PRs, CI"] --> Deploy["Deploy target"]
```

| # | Component | Lives | Responsible for |
|---|---|---|---|
| 1 | Software Product | Its own Git repository | The product's code, plus a `.factory/` folder: the project's choices, the engine config, the event log |
| 2 | Factory package (npm) | Installed globally or in the repo | The **Playbook** (roles, flow, predefined options, prompts), the project template, the `jzf` CLI, Factory HQ, the Web App |
| 3 | Factory HQ | One process next to Herdr | The factory's state, transitions and data; guards on transitions; the live event stream; serves the Web App |
| 4 | Harness | Herdr server + Claude Code (Codex after version 1) | Running and keeping agent sessions alive; reporting each agent's state |
| 5 | Web App | Served by HQ, opened in any browser | Showing everything at a glance, live |

How they talk:

- **Agents to HQ:** the `jzf` CLI (start a Step, finish a Step, report a verdict or a decision).
- **Herdr to HQ:** Herdr's socket events (an agent became idle, working, blocked or done).
- **HQ to the Web App:** a WebSocket stream of events.
- **Agents to Git:** one commit and push per Step, through `jzf` (chapter 6).
- **HQ from Git:** HQ rebuilds its state from the event log in Git (chapter 5), and pulls every few minutes to take in events committed elsewhere, such as a Discovery run in a Claude Code cloud session (D23).

Who drives the flow (D2): **an agent, for now.** The Manager and the Team leads read HQ's state and start agents through Herdr (chapter 4). HQ never starts an agent on its own in version 1; the one exception is the user's "Start next batch" button, which HQ answers by running `jzf next`. Later, HQ itself may start each Step's agent.

## Why this and not something else

- **HQ beside the agents, not around them.** HQ holds state and guards transitions, but Herdr and the engines run the agents. This keeps "no Factory Harness of our own" (D1).
- **An agent drives first (D2).** HQ driving the flow is more robust (it resumes by itself, the same input always gives the same next step), but it needs about one to two weeks of orchestration code. We start simple and move parts to HQ once they are proven.
- **One package.** The Playbook, CLI, HQ and Web App version together, so a project pins one version.

## Example

The Implementer for Task 3 finishes. It runs `jzf step finish`. HQ records the event, Git gets the commit, Herdr reports the pane as done, and the Web App shows Task 3 turning green within a second.

## For visuals

- The diagram above, animated: a Step's event travelling from an agent pane to HQ, to Git and to the Web App.
