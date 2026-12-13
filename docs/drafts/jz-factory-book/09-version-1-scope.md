---
chapter: 9
title: Version 1 scope
status: agreed
decisions: [D2, D7, D8, D11, D14, D18, D21, D23, D27, D30, D32, D33, D35, D37, D39, D40, D42, D45, D53, D55, D56, D57, D62, D64]
updated: 2026-12-10
---

# 9. Version 1 scope

> 🏭 **Factory Floor**: how the factory builds and maintains projects.

## The problem

The owner's own words, 8 December 2026: a habit of leaving projects half finished, and of putting too much into version 1. Each extra feature delays the first working run, and a project that never runs end to end never teaches us anything. The co-founder's job here is to say no, kindly and firmly.

## How it works

**The rule.** A feature is in version 1 only if the factory cannot take an app from init to deployed without it. Everything else waits until version 1 has been **built and tested on at least 2 apps**. Good ideas are not lost: they go to the Later list below, with what we already know about them.

**The finish line (D7).** Version 1 is done when the factory has taken **two greenfield web apps from `jzf init` to running**, unattended after the sittings: one small (about a week of a senior developer) and one medium (about a month). Both are hosted (D14): "running" means deployed, with the smoke checks green. The two apps are chosen before the golden path (D8), so the golden path supports exactly what they need and nothing more. Before them, a third app, the **Golden Example** (D57), is run end to end and scored against the real thing; it tunes the factory, so the two apps test a smoother one. Version 1 is three apps built.

### In version 1

| Area | In |
|---|---|
| Init and the first sitting | Discovery's Init, Interview, Brief and Setup ([chapter 16](16-other-phases-flow.md)), with web research in the interview, the completeness loop, the Product Brief, the Owner Setup List; the sitting is held on the Pi over SSH, from a laptop or the phone's terminal app |
| Product | Greenfield only, hosted web apps on one golden path ([chapter 10](10-golden-path.md)) |
| Providers | One provider per slot (host, database, LLM through OpenRouter, and the like), with a hand-kept Provider Notes file each |
| Flow | Discovery, Planning (Milestone Map included), Delivery, Release; version 1 ends at "deployed, smoke checks green", and demo comments are notes the owner reads; walking skeleton first; the Manager drives (D2) |
| Agents | Every agent a Herdr pane inside a worker container, and HQ executes every start (D27): unattended agents running code from the internet cannot be let loose on the owner's machine; Claude Code as the only engine, behind an engine interface and the engines file |
| State | Work records in Git as the truth about the work; runtime events in HQ's SQLite on the Pi, kept 30 days (D30, D40) |
| Isolation and secrets | Containers with no push credential (D32) and no secret; Doppler holds the factory's own secrets and Vercel each product's (D35, D40); the security baseline of [chapter 20](20-pi-infrastructure.md). Needed: without them no unattended run is safe, and products cannot get their secrets |
| Reporting | The four layers of [chapter 6](06-reporting-and-enforcement.md) (layer 3 is Claude Code's Stop hook) |
| Questions | Product Questions and Blocker Decisions; **Autopilot** only (Product Questions take defaults; the owner's Ask first or Autopilot preference is recorded as context, D42); a Pushover notification for each Blocker Decision; a later answer is a note the owner reads, unless the owner sends it as a fix request (D56) |
| Web App | Three views: Pulse, Needs you, Run map (a Step shows its agent and the last lines of its pane); decisions and costs through `jzf report`. No 3D. Served by HQ over Tailscale (D33, D40) |
| Measuring | Every check records its findings (D21). The Golden Example is the repeatable benchmark, rerun after Playbook changes and scored against the real app (D57). The two apps are the benchmark too: tokens, cost, the owner's minutes, calendar time against the senior-developer estimate, and the owner's comments after the demo. Each batch commits a measurement record at its Release Report ([chapter 16](16-other-phases-flow.md)), so the benchmark outlives the 30-day runtime history |

### Later: after 2 apps

Nothing cut is forgotten: when the factory's backlog is set up (bootstrap step 3, [chapter 19](19-bootstrap.md)), every row below, in both lists, becomes a backlog task tagged `someday`. Rows marked ✂️ were cut in design review 3 (9 December 2026, D40 unless another decision is named).

#### Flow

| Idea | Why it waits | What we know already |
|---|---|---|
| Other playbooks, to experiment with | One Playbook must work first | The Playbook is its own folder in the factory's repository, so a second one can sit beside it and a project can name which it runs |
| Other protocols, to experiment with | One Company Protocol must work first | The protocol is its own folder beside the playbooks (D64); a playbook names the protocol it runs on; HQ, not the protocol, enforces the safety guarantees, so a swapped protocol cannot remove them |
| **Feedback Phase** ✂️ | Version 1's finish line is "deployed"; iterating on a live app is version 1.1 | Demo comments and changed Product Question answers become Work Requests; "Start next batch" in Needs you; `hq next` starts the Interviewer for a short Discovery, then the Architect amends the spec, then a new batch's Manager examines the change; an "Interviewer is waiting" notice with the attach command |
| **Rollback** ✂️ (back with real users) | With no users, rolling forward (a fix Milestone, then the Release again) costs nothing | Vercel instant rollback (it stops promoting new production deploys until undone), Neon point-in-time restore for damaged data, `hq deploy rollback`, a Pre-launch check that every migration since the last tag only adds |
| **Reflect** Phase before Release | The owner placed it in 1.1. It needs a working loop to reflect on, and is the biggest token cost | Fresh-context agents compare the owner's wish, the plan and what was built; open the app and judge it like a user with an empty head; findings may send work back to Delivery or Planning. Inspired by the owner's habit: "open the front end and show me", with comments 90% of the time |
| Ask first mode (Product Questions that wait, Deploy Approval) and the budget-cap guard ✂️ (D42) | The Init Questions are all still asked and given to every agent as context; only the machinery behind these two waits | Ask first: Product Questions wait for the owner, the owner approves each production deploy. The guard: `hq step start` refuses new Steps at the cap, except the Manager's Blocker and decision Steps |
| Third question mode: **Notify and wait** | Two modes are enough to learn from | Pushover notification, wait N minutes (for example 20), then take the default |
| Reverting a default when a later answer differs | In version 1 a later answer is a note, or an owner fix request (D56) | Automatic revert of the changes tied to the default |
| The other two Task Ways: Test First alone, and Build then Test ✂️ | Version 1 runs Contract First on every Task, the strictest Way | The Team lead chose a Way per Task by risk, and Task Examination checked that the Way fit the risk |
| Parallel Tasks in a Milestone, each on its own branch and worktree ✂️ | One subscription window is the real limit; parallel Tasks only reach it sooner | Branches `m/<id>/t<n>`, merged into `m/<id>` by Refereeing's finish inside the container |
| CI for every Refereeing Round, and the Examination rerunning the proofs ✂️ | Full Verification on CI catches a false green one Stage later | Each is a CI round trip of minutes and uses the private-repository minutes |
| The Scout role ✂️ | Agents read the code themselves | Read-only answers to one question, a cheaper model |
| Evaluation Cases ✂️ | Linking findings across checks is analytics | A finding a check missed and a later one caught, kept to improve the checks |
| A Spike Step in the product flow | Products already get the walking skeleton, which flushes out the same unknowns | Weighed in D45 |
| Brownfield (the Survey part of Discovery) | Mapping foreign code is a project of its own | [Chapter 8](08-lifecycle.md) keeps the Survey row |
| HQ drives the flow (weighed in D2) | The agent-driven flow must work first | Resumes by itself; same input, same next step |
| Lighter mode for small projects; a modular factory the init agent configures | The owner's long-term picture ([chapter 1](01-vision.md)); needs the rigid version working and measured first | The vision, its glossary and its milestones: [the factory as a core plus packages](../factory-modularity-vision-2026-12-13.md) |

#### Agents and engines

| Idea | Why it waits | What we know already |
|---|---|---|
| Automatic Claude pull-request review on product repositories (each batch's pull request into `main`) | The in-flow Reviewer, Task Examination, the Examination and Full Verification already review every change; a second review on GitHub would spend allowance, the binding limit, and put a token in GitHub secrets. With no branch protection (D53) it could only advise | The Claude Code Action already reviews the factory's own pull requests (D55); reconsider if the in-flow Reviewer misses things in the two apps |
| Codex as an engine | One engine halves what can go wrong; version 1 already has the engine interface and a flat engines file | Codex hooks still to be checked |
| A layered engines file: a default, then Phase, Stage and role overrides ✂️ | One engine needs one setting per role, which the flat file gives | The sketch in [chapter 4](04-running-agents.md)'s first version, with Codex for the Tester or the Review Stage |
| Self-improvement: recording provider quirks and friction automatically | Needs runs to learn from | A standard record format for provider and friction notes; version 1 keeps them by hand |

#### Discovery and the phone

| Idea | Why it waits | What we know already |
|---|---|---|
| **Discovery from the phone in a Claude Code cloud session** ✂️ (D23; the first item back if the phone terminal proves painful) | It needs a detached mode of `hq` (building the context pack and applying the guards without HQ), a hand-over command to the Pi, HQ pulling from Git, and a way to install the package in the cloud session; 3 to 5 days | The owner granted it as an exception on 9 December 2026 and accepted losing it the same day |
| Answering Interview Rounds from Needs you: a card per Round with structured options and a free-text box, so the sitting can happen on a walk without a terminal | Raised in design review 5; worth doing if the phone terminal proves painful (spike S5). It needs no detached mode and no cloud session | HQ already records owner answers and wakes agents (D37); about 2 to 3 days in slice 6 |
| Discovery in the Claude chat app (not Claude Code), through HQ as a remote MCP connector or a manual hand-off | A cloud session already gives the phone experience; a remote connector would expose HQ to the internet | About 1 to 2 weeks for the connector, with OAuth |

#### Golden path and products

| Idea | Why it waits | What we know already |
|---|---|---|
| More golden paths: Astro for static sites, SolidStart for interactive apps, others | One proven path is enough for three apps | Built for it from the start (D62): a folder per path with its own version, the path pinned per project, a command contract. Each new path needs its own Golden Example run to tune; about 1 to 3 weeks for a TypeScript path on Vercel, more for a new host or language |
| Anthropic's API directly as the LLM provider | OpenRouter already reaches Anthropic's models with one key | The AI SDK makes it a setting |
| Several providers per provider slot; more kinds of product (games, APIs) | Each one multiplies testing | Start from Provider Notes |
| The local target: personal apps run from a clone with Docker, using the user's own AI subscription | Two hosted apps prove more of what the factory is for (D14); it can come as another app at any time | The app runs on the host and Docker runs services, so the user's own `claude` or `codex` login is used as-is (D11) |
| Public product repositories | Private is simpler for the event log | |

#### Infrastructure and secrets

| Idea | Why it waits | What we know already |
|---|---|---|
| The factory on a rented x86-64 server (Hetzner, Contabo, Hostinger), not only the Raspberry Pi | The Pi is enough for version 1, and it keeps the owner's subscription login on hardware the owner holds | Docker, Tailscale and HQ run the same on x86-64; the worker images must be built for both architectures (amd64 and arm64), so slice 0 avoids anything ARM-only. To check: the plan's terms for a subscription login on a rented server, and that the provider can read the disk (the card-loss runbook becomes a server-loss runbook) |
| GitHub Pro and a ruleset on each product's `main` | Until after the two apps, HQ alone guards `main` (D53) | About $4 a month; GitHub then refuses any push to `main` that is not a pull request, a second lock independent of HQ; private repositories on Free cannot protect branches (to verify) |
| A factory GitHub App for HQ's GitHub access | One fine-grained token per repository is enough for two apps (D39) | Tokens per request, one repository and one permission at a time; no manual token per project; an App cannot create a repository in a personal account, so `jzf init` keeps the owner's `gh` login |
| A Doppler project per product, synced to Vercel by Doppler's integration ✂️ | Product secrets straight into Vercel are enough for two apps | One vault, rotation from Doppler's web app, secrets surviving a dead card; needs a Doppler token able to create projects and the sync on the free plan (unverified) |
| The ops log: runtime events exported to a private GitHub repository every 15 minutes, with alarms, daily summaries and a project registry ✂️ | It protected only diagnostics against a dead card | One local transaction per event, an exporter appending unsent rows to `ops/YYYY-MM.jsonl`, one commit per batch, unique IDs; alarms at 1 hour and 24 hours or 10,000 events; about 20 MB a year |
| Cloud sync of the cache (Turso or another) | Nothing needs it yet | libSQL keeps the door open |
| Dynamic admission: free memory, memory pressure and temperature, with a queue ✂️ | Static caps sized to fit 8 GB never reach those limits | The blueprint's thresholds: a reserve of 1.5 GiB, a warning near 75 °C, a pause near 80 °C |
| GitHub Actions, notifications and event export in slice 0's tracer bullet ✂️ | None is a risk that could change the architecture | CI comes with slice 1 (the template's CI) and slice 5 (`hq ci run`), notifications with slice 3b; event export is the ops-log row above |

#### Web App and notifications

| Idea | Why it waits | What we know already |
|---|---|---|
| A PDF edition of the teaching book, in Typst | The teaching book is an interactive web book first, for its quizzes | Built from the same Markdown; for reading offline and printing |
| The Agents, Decisions and Findings-and-costs views ✂️ | Three views are enough to watch and answer; `jzf report` covers the rest | Agents: role, model, state, Step, time, tokens, Peek (the last lines of its pane). Decisions: filter chips, one row per decision, a Change button. Findings and costs: run totals, cost by Phase and role, check yield (findings per check, D21). A fifth "More" tab on the phone |
| A richer Web App: animations, diagrams, 3D | One clear board first | The book's "For visuals" hints |
| More kinds of notification than "needs you" and "it's live" ✂️ | Two kinds cover what the owner must act on | Outbox alarms and per-event notices were in the first design |
| Release demo pictures ✂️ | The owner checks the live app at the demo | Made from events and the Proof Walk |
| Story entries as a product-flow work record ✂️ | The Story's design is open; entries stay in the factory's own build | [Chapter 17](17-web-app.md)'s Story section |
| Metrics, analytics, monitoring beyond the two apps' numbers | Start simple | |

### Designed, then set aside

Mechanisms replaced by simpler ones; kept here so they are not designed twice. Each is also a `someday` task.

| Mechanism | Replaced by | What it was |
|---|---|---|
| A file watcher (`inotify`) and a 30-second sweep for the mailbox ✂️ | A one-second poll, which cannot miss an event | `inotify` works through native bind mounts; watchers can miss events, hence the sweep |
| A pusher container started per push ✂️ | One Git keeper, with one credential path | A per-push pusher with a read-only workspace, a fresh repository and an exact commit (D32) |
| `jzf step checkpoint` ✂️ | Small Steps, which need no mid-Step push | It pushed work mid-Step the same way as `finish` |
| Engine hooks (each tool call) as a source for HQ ✂️ | Herdr, Docker, `hq` and the transcript | Observed per tool call |
| The machine Cut Check and Map Check ✂️ | Their rules in the Examination briefs | The Task rules (count, criteria per Task, a proof per criterion) and the map rules (every spec section in a Milestone, size limits) |
| The Implementer's Tidy Pass ✂️ | The Reviewer's check | It replaced the Polisher (D18); tidying catches few defects |
| Stopping a container that waits on the owner for more than 12 hours ✂️ | Nothing: not needed at one Milestone at a time | It would be recreated on the answer by the standing-role restore (D37) |

## Why this and not something else

- **A finish line of two apps**, not a feature list: features can grow forever; two deployed apps is a fact.
- **Claude Code only**: the owner wants swappable engines; version 1 keeps that promise with an engine interface and a flat engines file. Shipping a second engine before the first works doubles the unknowns.
- **Greenfield only**: brownfield needs a survey of code the factory did not write, which is a hard problem on its own.

## Example

Mid-build, the idea comes up: "the Web App should show each agent as a 3D character walking between Stages." Answer: great idea, Later list, after 2 apps. Version 1 shows a pane turning green.

## For visuals

- Two columns, In and Later, with a gate between them labelled "after 2 apps".
