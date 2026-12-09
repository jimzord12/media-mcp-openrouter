---
chapter: 17
title: The Web App
status: agreed
decisions: [D17, D21, D24, D33]
updated: 2026-12-09
---

# 17. The Web App

## The problem

The user is not at a monitor; they are walking, or doing something else. They need to know in seconds: is the run moving, does it need me, what did it cost, and is it on track. Version 1 has one rule from chapter 9: **one clear live board, no 3D yet**. The ultra-visual version (animations, diagrams, 3D) comes after the two apps, built on the same data.

## How it works

The Web App is served by HQ and reads only HQ's API: the state built from events (chapter 12), live through a WebSocket. It writes only through HQ too: answering a Blocker is an event, like everything else.

**Mobile first.** Every view works one-handed on a phone; the desktop gets more columns, not more features.

### Version 1's views

| View | Answers | Shows | Writes |
|---|---|---|---|
| **Pulse** (home) | Is it moving? Does it need me? | The run's state in one word and colour (running, waiting for you, usage limit until 15:00, failed); the current Phase and Stage; a progress bar per Release Batch; the "Needs you" count; tokens and cost today | |
| **Needs you** | What must I do? | Blocker Decisions, with options and the ⭐ recommendation; Product Questions answered by default, which the user may change; Owner Setup items; in Strict mode, Deploy Approvals; a box for demo comments and a "Start next batch" button | Answers, comments, "Start next batch" |
| **Run map** | Where exactly is it? | Release Batch → Milestones → Tasks → Steps as bead tracks, coloured by state; tap a Step for its agent, engine, time, tokens, commit and findings | |
| **Agents** | Who is working now? | Each live agent: role, engine and model, state from Herdr, its Step, how long, tokens; **Peek**: the last lines of its pane | |
| **Decisions** | What was decided without me? | The Manager's decision log: what, where, options, choice, why | |
| **Findings and costs** | Do the checks pay? | Findings per check (D21), with zero counts; tokens and cost per role and Phase; plain tables | |

The Agents view also shows the **usage window** of the engine's plan, because when it runs out the agents stop; HQ marks their Steps waiting and wakes them at the reset (D17).

### Where Decisions and Findings and costs sit

A phone's bottom bar holds four tabs (Pulse, Needs you, Run map, Agents). A fifth tab, **More**, lists Decisions and Findings and costs (settings later). Shortcuts matter more: Pulse's cost tile opens Findings and costs; "12 decided without you" on Needs you opens Decisions.

- **Decisions:** filter chips (all; Product Questions, the defaults the user can still change; Manager decisions; Blockers answered); one row per decision, newest first: number, where (Phase › Stage), the question in one line, the choice, and "can still change" or "hard to undo"; a tap shows the options, the reason, and for a Product Question a Change button, which becomes new work. Needs you shows what is open now; Decisions is the whole history.
- **Findings and costs:** run totals (tokens, money, calendar time against the senior-developer estimate); cost by Phase and by role as bars; **check yield** (D21): per check, its runs, how often it found something, its findings and its average tokens, flagging a check with no findings over many runs as a lighter-mode candidate; pauses (usage windows hit, time waiting for the user). It is the screen that tests the pitch: more tokens, much less attention.

Not drawn yet; low risk to draw later.

### The Story (requirement; design open)

The owner's need, stated on 9 December 2026: after a month away, remembering almost nothing, the owner gets the whole picture back in a few minutes. Agents move faster than a person can follow; this view is the answer.

- **A story, beside the roadmap.** Not the list of Tasks, but a narrative: what this is, the problem it solves, the roadmap, and how we got here (the first slice was about this, the second about that), up to where we are now.
- **Small chunks, top-down.** Each chunk takes about a minute and shows the tip of the iceberg, with visuals. Deeper detail exists for every chunk, but only on request; usually the big picture brings the details back by itself.
- **Drawn from the record, not from an agent's memory.** The chunks are built from recorded material (the roadmap, the decision log, HQ's events), so they match what happened, and a predefined format keeps the token cost low.
- **Its raw material starts now.** Each finished Task or slice adds a short story entry (what was done, why, how it connects to the rest), from slice 0 on, before HQ or the Web App exist.

How it is drawn and delivered is open (chapter 7), for a separate design session.

### Later (after the two apps)

Animated flows, a timeline replay of a run, diagrams of the Phases lighting up, 3D, several projects at once, analytics dashboards.

### Reaching it (D24, D33)

Through **Tailscale**: a private network between the user's phone and the Pi, free for personal use. Nothing is exposed to the internet. **HQ serves the Web App itself**: a static Next.js build (no server-side rendering), on the same address as its API, published to the tailnet with Tailscale Serve. Tailscale Serve strips any identity headers a request arrives with and adds its own (`Tailscale-User-Login`), so HQ checks in one middleware that the caller is the owner.

The Web App is mostly for watching. Its few writes (answering a Blocker, changing a Product Question's default, demo comments, "Start next batch") are real actions on the Pi, which is why only the owner's devices can reach it.

Weighed and set aside:

- **A Vercel-hosted front end calling the Pi over Tailscale** (the owner's Pi research, Q05; set aside on 9 December 2026, D33). It works and strangers still cannot reach the API, but it buys little (the page would load while the Pi is off, empty) and adds four risks: no server-side rendering (Vercel's servers are not on the tailnet); Chrome's local-network protection may block or prompt for a public site calling a tailnet address (untested); the front end and HQ deploy separately and can mismatch; and a compromised Vercel account or build would run its code on the owner's own device, inside the tailnet, as the owner. The same static build can move to Vercel later in a few hours.
- **Cloudflare Tunnel and Access**: it moves nothing off the Pi, and would put HQ, which controls Docker, on the internet behind one login policy; it also needs a domain.
- **Home Wi-Fi only**: useless on a walk.

### Mockup

A private mockup of Pulse, Needs you, Run map and Agents (sample data from a Finish Line run): https://claude.ai/artifact/VnPSt13GaMKs42rLnd74uk. Dark, mobile first, one colour per state; clickable in Play: the Blocker card, the Step beads (round = agent Step, square = machine Step) and each agent's Peek. The owner liked the look on 9 December 2026.


## Why this and not something else

- **A read-only board, answering in chat**: simpler, but the user would need a second tool to answer a Blocker, and answers would not be events.
- **The ultra-visual version first**: the owner's wish, but it would be designed before the data is proven, and redrawn.

## Example

**What else sends a Pushover.** Besides Blockers, the outbox alarms and "it's live": anything waiting on the owner (a login expired, the CI budget reached, a credential refused), with the exact repair; an open Blocker again after 12 hours, then daily; and "the Interviewer is waiting" when Discovery starts for waiting Work Requests, with the attach command. The same items appear on Needs you.

On a walk, a Pushover arrives: "Finish Line needs you: 1 decision". The user opens Pulse (amber: waiting for you), taps Needs you, reads the Blocker (the GitHub App needs a production callback URL the agent cannot set), sets it in GitHub, taps "Done". The run continues; Pulse turns blue.

## For visuals

- The Pulse view as a large coloured ring with one word in it, the Run map as bead tracks under it.
