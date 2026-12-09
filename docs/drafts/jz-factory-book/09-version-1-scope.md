---
chapter: 9
title: Version 1 scope
status: agreed
decisions: [D7, D8, D11, D14, D23, D27, D30, D33, D34, D35]
updated: 2026-12-09
---

# 9. Version 1 scope

## The problem

The owner's own words, 8 December 2026: a habit of leaving projects half finished, and of putting too much into version 1. Each extra feature delays the first working run, and a project that never runs end to end never teaches us anything. The co-founder's job here is to say no, kindly and firmly.

## How it works

**The rule.** A feature is in version 1 only if the factory cannot take an app from init to deployed without it. Everything else waits until version 1 has been **built and tested on at least 2 apps**. Good ideas are not lost: they go to the Later list below, with what we already know about them.

**The finish line (D7).** Version 1 is done when the factory has taken **two greenfield web apps from `jzf init` to running**, unattended after the sittings: one small (about a week of a senior developer) and one medium (about a month). Both are hosted (D14): "running" means deployed, with the smoke checks green. The two apps are chosen before the golden path (D8), so the golden path supports exactly what they need and nothing more.

### In version 1

| Area | In |
|---|---|
| Init and the first sitting | Discovery's Init, Interview, Brief and Setup (chapter 16), with web research in the interview, the completeness loop, the Product Brief, the Owner Setup List; Discovery can run in a Claude Code cloud session from a phone (D23: an exception the owner granted to the rule above, because the first sitting is where the owner's attention matters most) |
| Product | Greenfield only, hosted web apps on one golden path (chapter 10) |
| Providers | One provider per slot (host, database, LLM through OpenRouter, and the like), with a hand-kept Provider Notes file each |
| Flow | Discovery, Planning (Milestone Map included), Delivery, Release, Feedback (comments only); walking skeleton first; the Manager drives (D2) |
| Agents | Every agent a Herdr pane inside a worker container, and HQ executes every start (D27): unattended agents running code from the internet cannot be let loose on the owner's machine; Claude Code as the only engine, behind an engine interface and the engines file |
| State | Work records in Git as the truth about the work; runtime events in HQ's SQLite, exported to the ops log (D30) |
| Isolation and secrets | Containers with no push credential (D32) and no secret; Doppler holds every secret (D35); the security baseline of chapter 20. Needed: without them no unattended run is safe, and products cannot get their secrets |
| Reporting | The four layers of chapter 6 (layer 3 is Claude Code's Stop hook) |
| Questions | Product Questions and Blocker Decisions; two modes: **Autopilot** (Product Questions take defaults) and **Strict** (wait); a Pushover notification for each Blocker Decision; a later answer becomes new work |
| Web App | One live board: batches, Milestones, Steps, agents and their state, the inbox. No 3D. Served by HQ over Tailscale (D33) |
| Measuring | Every check records its findings (D21). The two apps are the benchmark: tokens, cost, the user's minutes, calendar time against the senior-developer estimate, and the user's comments after the demo |

### Later: after 2 apps

| Idea | Why it waits | What we know already |
|---|---|---|
| **Reflect** Phase before Release | The owner placed it in 1.1. It needs a working loop to reflect on, and is the biggest token cost | Fresh-context agents compare the user's wish, the plan and what was built; open the app and judge it like a user with an empty head; findings may send work back to Delivery or Planning. Inspired by the owner's habit: "open the front end and show me", with comments 90% of the time |
| Third question mode: **Notify and wait** | Two modes are enough to learn from | Pushover notification, wait N minutes (for example 20), then take the default |
| Reverting a default when a later answer differs | A later answer can be new work in version 1 | Automatic revert of the changes tied to the default |
| Codex as an engine | One engine halves what can go wrong; the engine interface is there | Codex hooks still to be checked |
| Brownfield (the Survey part of Discovery) | Mapping foreign code is a project of its own | Chapter 8 keeps the Survey row |
| Anthropic's API directly as the LLM provider | OpenRouter already reaches Anthropic's models with one key | The AI SDK makes it a setting |
| Several providers per slot, more kinds of product (games, APIs) | Each one multiplies testing | Start from Provider Notes |
| Self-improvement: recording provider quirks and friction automatically | Needs runs to learn from | A standard record format for provider and friction notes; version 1 keeps them by hand |
| HQ drives the flow (D2's option B) | The agent-driven flow must work first | Resumes by itself; same input, same next step |
| Lighter mode for small projects; a modular factory the init agent configures | The owner's long-term picture (chapter 1); needs the rigid version working and measured first | |
| The local target: personal apps run from a clone with Docker, using the user's own AI subscription | Two hosted apps prove more of what the factory is for (D14); it can come as a third app at any time | The app runs on the host and Docker runs services, so the user's own `claude` or `codex` login is used as-is (D11) |
| Discovery in the Claude chat app (not Claude Code), through HQ as a remote MCP connector or a manual hand-off | A cloud session already gives the phone experience (D23); a remote connector would expose HQ to the internet | About 1 to 2 weeks for the connector, with OAuth |
| Cloud sync of the cache (Turso or another) | Nothing needs it yet | libSQL keeps the door open |
| A factory GitHub App for HQ's GitHub access | One fine-grained token per repository is enough for two apps (D39) | Tokens per request, one repository and one permission at a time; no manual token per project; an App cannot create a repository in a personal account, so `jzf init` keeps the owner's `gh` login |
| Public product repositories | Private is simpler for the event log | |
| A richer Web App: animations, diagrams, 3D | One clear board first | The book's "For visuals" hints |
| Metrics, analytics, monitoring beyond the two apps' numbers | Start simple | |

## Why this and not something else

- **A finish line of two apps**, not a feature list: features can grow forever; two deployed apps is a fact.
- **Claude Code only**: the owner wants swappable engines, and the engine file and interface keep that promise. Shipping a second engine before the first works doubles the unknowns.
- **Greenfield only**: brownfield needs a survey of code the factory did not write, which is a hard problem on its own.

## Example

Mid-build, the idea comes up: "the Web App should show each agent as a 3D character walking between Stages." Answer: great idea, Later list, after 2 apps. Version 1 shows a pane turning green.

## For visuals

- Two columns, In and Later, with a gate between them labelled "after 2 apps".
