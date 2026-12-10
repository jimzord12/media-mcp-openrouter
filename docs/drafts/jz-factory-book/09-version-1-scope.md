---
chapter: 9
title: Version 1 scope
status: agreed
decisions: [D7, D8, D11, D14, D27, D30, D33, D34, D35, D40, D50, D51]
updated: 2026-12-10
---

# 9. Version 1 scope

> 🏭 **Factory Floor**: how the factory builds and maintains projects.

## The problem

The owner's own words, 8 December 2026: a habit of leaving projects half finished, and of putting too much into version 1. Each extra feature delays the first working run, and a project that never runs end to end never teaches us anything. The co-founder's job here is to say no, kindly and firmly.

## How it works

**The rule.** A feature is in version 1 only if the factory cannot take an app from init to deployed without it. Everything else waits until version 1 has been **built and tested on at least 2 apps**. Good ideas are not lost: they go to the Later list below, with what we already know about them.

**The finish line (D7).** Version 1 is done when the factory has taken **two greenfield web apps from `jzf init` to running**, unattended after the sittings: one small (about a week of a senior developer) and one medium (about a month). Both are hosted (D14): "running" means deployed, with the smoke checks green. The two apps are chosen before the golden path (D8), so the golden path supports exactly what they need and nothing more.

### In version 1

| Area | In |
|---|---|
| Init and the first sitting | Discovery's Init, Interview, Brief and Setup (chapter 16), with web research in the interview, the completeness loop, the Product Brief, the Owner Setup List; the sitting is held on the Pi over SSH, from a laptop or the phone's terminal app |
| Product | Greenfield only, hosted web apps on one golden path (chapter 10) |
| Providers | One provider per slot (host, database, LLM through OpenRouter, and the like), with a hand-kept Provider Notes file each |
| Flow | Discovery, Planning (Milestone Map included), Delivery, Release; version 1 ends at "deployed, smoke checks green", and demo comments are notes the owner reads; walking skeleton first; the Manager drives (D2) |
| Agents | Every agent a Herdr pane inside a worker container, and HQ executes every start (D27): unattended agents running code from the internet cannot be let loose on the owner's machine; Claude Code as the only engine, behind an engine interface and the engines file |
| State | Work records in Git as the truth about the work; runtime events in HQ's SQLite on the Pi, kept 30 days (D30, D40) |
| Isolation and secrets | Containers with no push credential (D32) and no secret; Doppler holds the factory's own secrets and Vercel each product's (D35, D40); the security baseline of chapter 20. Needed: without them no unattended run is safe, and products cannot get their secrets |
| Reporting | The four layers of chapter 6 (layer 3 is Claude Code's Stop hook) |
| Questions | Product Questions and Blocker Decisions; **Autopilot** only (Product Questions take defaults; the owner's Ask first or Autopilot preference is recorded as context, D42); a Pushover notification for each Blocker Decision; a later answer is a note the owner reads (whether an owner request can reach a running batch is open, chapter 7, review R5-02) |
| Web App | Three views: Pulse, Needs you, Run map (a Step shows its agent and the last lines of its pane); decisions and costs through `jzf report`. No 3D. Served by HQ over Tailscale (D33, D40) |
| Measuring | Every check records its findings (D21). The two apps are the benchmark: tokens, cost, the owner's minutes, calendar time against the senior-developer estimate, and the owner's comments after the demo. Each batch commits a measurement record at its Release Report (chapter 16, review R5-07), so the benchmark outlives the 30-day runtime history |

### Later: after 2 apps

| Idea | Why it waits | What we know already |
|---|---|---|
| **Feedback Phase** (cut in review Round 3, 9 December 2026, R3-05) | Version 1's finish line is "deployed"; iterating on a live app is version 1.1 | Demo comments and changed Product Question answers become Work Requests; "Start next batch" in Needs you; `jzf next` starts the Interviewer for a short Discovery, then the Architect amends the spec, then a new batch's Manager examines the change; an "Interviewer is waiting" notice with the attach command |
| **Rollback** (cut in review Round 3, 9 December 2026, R3-11; back with real users) | With no users, rolling forward (a fix Milestone, then the Release again) costs nothing | Vercel instant rollback (it stops promoting new production deploys until undone), Neon point-in-time restore for damaged data, `jzf deploy rollback`, a Pre-launch check that every migration since the last tag only adds |
| **Discovery from the phone in a Claude Code cloud session** (D23; cut in review Round 3, 9 December 2026, R3-04; the first item back if the phone terminal proves painful) | It needs a detached mode of `jzf` (building the context pack and applying the guards without HQ), a hand-over command to the Pi (the name `jzf resume` now belongs to the owner's controls, D50), HQ pulling from Git, and a way to install the package in the cloud session; 3 to 5 days | The owner granted it as an exception on 9 December 2026 and accepted losing it the same day |
| **Reflect** Phase before Release | The owner placed it in 1.1. It needs a working loop to reflect on, and is the biggest token cost | Fresh-context agents compare the owner's wish, the plan and what was built; open the app and judge it like a user with an empty head; findings may send work back to Delivery or Planning. Inspired by the owner's habit: "open the front end and show me", with comments 90% of the time |
| Third question mode: **Notify and wait** | Two modes are enough to learn from | Pushover notification, wait N minutes (for example 20), then take the default |
| Reverting a default when a later answer differs | In version 1 a later answer is a note (chapter 7, review R5-02) | Automatic revert of the changes tied to the default |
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
| The ops log: runtime events exported to a private GitHub repository through an outbox every 15 minutes, with alarms, daily summaries and a project registry | Cut in review Round 3, 9 December 2026 (D40). It protected only diagnostics against a dead card | Designed in chapter 5's first version (D30): one local transaction per event, an exporter appending unsent rows to `ops/YYYY-MM.jsonl`, one commit per batch, unique IDs; alarms at 1 hour and 24 hours or 10,000 events; about 20 MB a year |
| The Agents, Decisions and Findings-and-costs views of the Web App | Cut in review Round 3, 9 December 2026 (D40). Three views are enough to watch and answer; `jzf report` covers the rest | Agents: role, model, state, Step, time, tokens, Peek (the last lines of its pane). Decisions: filter chips, one row per decision, a Change button. Findings and costs: run totals, cost by Phase and role, check yield (findings per check, D21). A fifth "More" tab on the phone |
| Parallel Tasks in a Milestone, each on its own branch and worktree | Cut in review Round 3, 9 December 2026 (D40). One subscription window is the real limit; parallel Tasks only reach it sooner | Branches `m/<id>/t<n>`, merged into `m/<id>` by Refereeing's finish inside the container |
| A Doppler project per product, synced to Vercel by Doppler's integration | Cut in review Round 3, 9 December 2026 (D40). Product secrets straight into Vercel are enough for two apps | One vault, rotation from Doppler's web app, secrets surviving a dead card; needs a Doppler token able to create projects and the sync on the free plan (unverified) |
| CI for every Refereeing Round and the Examination's proofs rerun | Cut in review Round 3, 9 December 2026 (D40). Full Verification on CI catches a false green one Stage later | Each is a CI round trip of minutes and uses the private-repository minutes |
| Ask first mode (Product Questions that wait, Deploy Approval) and the budget-cap guard | Cut in review Round 3, 9 December 2026 (D42). The Init Questions are all still asked: the answers are context for every agent; only the machinery behind these two waits | Ask first: Product Questions wait for the owner, the owner approves each production deploy. The guard: `jzf step start` refuses new Steps at the cap, except the Manager's Blocker and decision Steps |
| The other two Task Ways: Test First alone, and Build then Test (with After-code Test Writing) | Cut in review Round 3, 9 December 2026 (D40). Version 1 runs Contract First on every Task, the strictest Way | The Team lead chose a Way per Task by risk, and Task Examination checked that the Way fit the risk |
| GitHub Actions, notifications and event export in slice 0's tracer bullet | Cut in review Round 3, 9 December 2026 (D40). None is a risk that could change the architecture | They come with slices 2, 4 and 5 |
| A file watcher (`inotify`) and a 30-second sweep for the mailbox | Cut in review Round 3, 9 December 2026 (D40). A one-second poll cannot miss an event | `inotify` works through native bind mounts; watchers can miss events, hence the sweep |
| A pusher container started per push, separate from the mirror on the host | Cut in review Round 3, 9 December 2026 (D40). One Git keeper has one credential path | The per-push pusher with a read-only workspace, a fresh repository and an exact commit (D32) |
| Dynamic admission: free memory, memory pressure and temperature, with a queue and an "admitted" event | Cut in review Round 3, 9 December 2026 (D40). Static caps sized to fit 8 GB never reach those limits | The blueprint's thresholds: a reserve of 1.5 GiB, a warning near 75 °C, a pause near 80 °C |
| An engines file resolved from a default to a Phase, a Stage and a role override, behind an engine interface | Cut in review Round 3, 9 December 2026 (D40). One engine (D34) needs one setting per role | The sketch in chapter 4's first version, with Codex for the Tester or the Review Stage |
| The machine Cut Check and Map Check | Cut in review Round 3, 9 December 2026 (D40). Their rules live in the Examination briefs | The Task rules (count, criteria per Task, a proof per criterion) and the map rules (every spec section in a Milestone, size limits) |
| The Implementer's Tidy Pass | Cut in review Round 3, 9 December 2026 (D40). Tidying catches few defects; the Reviewer still checks | It replaced the Polisher (D18) |
| The Scout role | Cut in review Round 3, 9 December 2026 (D40). Agents read the code themselves | Read-only answers to one question, a cheaper model |
| Evaluation Cases | Cut in review Round 3, 9 December 2026 (D40). Linking findings across checks is analytics | A finding a check missed and a later one caught, kept to improve the checks |
| `jzf step checkpoint` | Cut in review Round 3, 9 December 2026 (D40). A Step is small enough not to need a mid-Step push | It pushed work mid-Step the same way as `finish` |
| Stopping a container that waits on the owner for more than 12 hours | Cut in review Round 3, 9 December 2026 (D40). Not needed at one Milestone at a time | It would be recreated on the answer by the standing-role restore (D37) |
| Engine hooks (each tool call) as a source for HQ | Cut in review Round 3, 9 December 2026 (D40). Herdr, Docker, `jzf` and the transcript are enough | Observed per tool call |
| Story entries as a product-flow work record | Cut in review Round 3, 9 December 2026 (D40). The Story's design is open; entries stay in the factory's own build | Chapter 17's Story section |
| Release demo pictures | Cut in review Round 3, 9 December 2026 (D40). The owner checks the live app at the demo | Made from events and the Proof Walk |
| Answering Interview Rounds from Needs you (a card per Round with structured options and a free-text box), so the sitting can happen on a walk without a terminal | Raised in review Round 5 (R5-12); worth doing if the phone terminal proves painful (spike S5). Not D23: it needs no detached mode and no cloud session | HQ already records owner answers and wakes agents (D37); about 2 to 3 days in slice 6 |
| More kinds of notification than "needs you" and "it's live" | Cut in review Round 3, 9 December 2026 (D40). Two kinds cover what the owner must act on | Outbox alarms and per-event notices were in the first design |

## Why this and not something else

- **A finish line of two apps**, not a feature list: features can grow forever; two deployed apps is a fact.
- **Claude Code only**: the owner wants swappable engines, and the engine file and interface keep that promise. Shipping a second engine before the first works doubles the unknowns.
- **Greenfield only**: brownfield needs a survey of code the factory did not write, which is a hard problem on its own.

## Example

Mid-build, the idea comes up: "the Web App should show each agent as a 3D character walking between Stages." Answer: great idea, Later list, after 2 apps. Version 1 shows a pane turning green.

## For visuals

- Two columns, In and Later, with a gate between them labelled "after 2 apps".
