---
chapter: 6
title: Reporting and enforcement
status: agreed
decisions: [D5]
updated: 2026-12-09
---

# 6. Reporting and enforcement

## The problem

A live view and a reliable record need every agent to tell HQ when a Step starts and ends. An instruction to "report" is easy to forget, and an agent's word is a claim, not proof.

## How it works

Four layers, from soft to hard:

| # | Layer | How | Works on |
|---|---|---|---|
| 1 | **Need** | `jzf step start` returns the Step's brief; `jzf step finish` returns what comes next. An agent that skips them has no work | Any engine |
| 2 | **One commit path** (D5) | `jzf step finish` writes the event, commits and pushes in one act. Git hooks refuse any other commit or push on factory branches; `jzf step checkpoint` saves work mid-Step | Any engine |
| 3 | **Engine gate** | A Claude Code Stop hook will not let the agent end its turn while its Step is open, and names the command to run, with a retry cap | Claude Code; Codex to be checked |
| 4 | **Watchdog** | HQ sees in Herdr that a pane went idle with no `finish`, prompts that agent once, then marks it red in the Web App | Any engine |

Four sources feed HQ, near real time:

| Source | Tells HQ | Kind |
|---|---|---|
| Herdr socket events | Each agent's state: idle, working, blocked, done | Observed |
| `jzf` calls | Step started or finished, verdicts, decisions | Claimed |
| Engine hooks (optional) | Each tool call | Observed |
| The engine's usage record, read by `jzf step finish` (Claude Code's session transcript) | Tokens per Step, priced at the API-equivalent rate | Observed |

**Cost.** A subscription has no bill per Step, so the factory prices each Step's tokens at the API rate. That number feeds the measurements of chapter 9, the cost tiles of chapter 17 and the budget cap of chapter 8. When the cap is reached, HQ's guard refuses `jzf step start`; it decides nothing, and the Manager brings the Blocker Decision to the user.

An agent with a shell could still fake a `jzf` call. Observed signals cross-check claims, and HQ flags a mismatch.

## Why this and not something else

- **Instructions alone** were the first version's approach; they depend on the agent remembering.
- **Plain commits allowed, checked afterwards** (D5's option B) gives agents more freedom but finds drift only after it happens. Making `jzf step finish` the only commit path prevents it.

## Example

An Implementer finishes coding and stops without reporting. The Stop hook sends it back with "run `jzf step finish …`". On an engine without such a hook (Codex, after version 1), the watchdog prompts it instead. Either way, its work cannot reach Git without the event.

## For visuals

- Four concentric rings around an agent, labelled Need, One commit path, Engine gate, Watchdog.
