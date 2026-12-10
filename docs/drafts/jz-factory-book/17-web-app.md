---
chapter: 17
title: The Web App
status: agreed
decisions: [D17, D21, D24, D33, D40, D43, D50, D56]
updated: 2026-12-10
---

# 17. The Web App

> 🏭 **Factory Floor**: how the factory builds and maintains projects.

## The problem

The owner is not at a monitor; they are walking, or doing something else. They need to know in seconds: is the run moving, does it need me, what did it cost, and is it on track. Version 1 has one rule from [chapter 9](09-version-1-scope.md): **one clear live board, no 3D yet**. The ultra-visual version (animations, diagrams, 3D) comes after the two apps, built on the same data.

## How it works

The Web App is served by HQ and reads only HQ's API: the state built from events ([chapter 12](12-states.md)), live through a WebSocket. It writes only through HQ too: answering a Blocker is an event, like everything else.

**Mobile first.** Every view works one-handed on a phone; the desktop gets more columns, not more features.

### Version 1's views

| View | Answers | Shows | Writes |
|---|---|---|---|
| **Pulse** (home) | Is it moving? Does it need me? | The run's state in one word and colour (running, waiting for you, usage limit until 15:00, failed); the current Phase and Stage; a progress bar per Release Batch; the "Needs you" count; tokens and cost today; the **Since you last looked** card (below); "updated hh:mm" | **Pause** and **Resume** (D50) |
| **Needs you** | What must I do? | Blocker Decisions, with options and the ⭐ recommendation; Product Questions answered by default, which the owner may change; Owner Setup items; a box for demo comments, kept as notes, and **Something's wrong** / **Looks good** (an owner fix request, D56); **Before you go** ([chapter 12](12-states.md)); and the **Review stack** below | Answers, comments, swipes |
| **Run map** | Where exactly is it? | Release Batch → Milestones → Tasks → Steps as bead tracks, coloured by state; tap a Step for its agent, its state, time, tokens, commit and findings, and the **last lines of its agent's pane** | |

Pulse also shows the **usage window** of the engine's plan, because when it runs out the agents stop; HQ marks their Steps waiting and wakes them at the reset (D17).

**Decisions and costs without a screen (D40).** `jzf report` prints, as plain text, the decision log (what, where, options, choice, why) and the findings and costs (findings per check with zero counts, D21; tokens and cost per role and Phase). The Web App serves the same text as a plain page, linked from Pulse, so the owner needs no SSH to read it. The Agents, Decisions and Findings-and-costs views are on the Later list.

**Since you last looked.** After three days away, one word on Pulse does not say what happened. So Pulse opens with a card HQ builds from its records, with no tokens: Milestones merged, decisions the Manager took, defaults taken, failures and recoveries, the weekly allowance and cost used, what comes next, and an estimate of when the batch ends from the measured allowance per Milestone. "Last looked" is the owner's last visit. It is a card, not the cut Decisions view: it summarises and links to `jzf report`'s page.

**When HQ itself is down.** Every notice comes from HQ, so a dead HQ is silent, and silence looks like progress. Pulse shows "updated hh:mm" and, when the live stream drops, says "HQ unreachable" instead of showing stale state as current. The dead-man check that alerts the owner is in [chapter 20](20-pi-infrastructure.md).

### The Story (requirement; design open)

The owner's need, stated on 9 December 2026: after a month away, remembering almost nothing, the owner gets the whole picture back in a few minutes. Agents move faster than a person can follow; this view is the answer.

- **A story, beside the roadmap.** Not the list of Tasks, but a narrative: what this is, the problem it solves, the roadmap, and how we got here (the first slice was about this, the second about that), up to where we are now.
- **Small chunks, top-down.** Each chunk takes about a minute and shows the tip of the iceberg, with visuals. Deeper detail exists for every chunk, but only on request; usually the big picture brings the details back by itself.
- **Drawn from the record, not from an agent's memory.** The chunks are built from recorded material (the roadmap, the decision log, HQ's events), so they match what happened, and a predefined format keeps the token cost low.
- **Its raw material starts now.** Each finished Task or slice adds a short story entry (what was done, why, how it connects to the rest), from slice 0 on, before HQ or the Web App exist.

How it is drawn and delivered is open ([chapter 7](07-open-questions.md)), for a separate design session.

### The Review stack (D43)

The owner does not read long reports: at the first factory's Pit Stops (its pause points for the owner) the answer was "yes to all". So what the owner should see but need not answer now becomes a stack of cards, reviewed when the owner likes, by swiping.

- **What goes in:** Friction Triage's recommendations ([chapter 11](11-phases.md)), and decisions the Manager took alone that are hard to undo. Blocking, urgent questions stay Blocker Decisions, not cards.
- **A card** is read in 20 to 30 seconds: its kind, project and when; the problem in one line; the ⭐ recommendation; two facts (impact, how easy to undo). A tap opens a details page with the options, the reason and the evidence.
- **Swipe right** accepts (a friction card becomes an issue HQ files; a decision is confirmed). **Swipe left** rejects (a friction card is dropped with the reason; a rejected decision becomes a Blocker the Manager must revisit).
- **Card Groups.** A big decision is split into a few cards under one group header, with its progress ("2 of 3"), so the mind gets a boundary: one group is one subject.
- Every swipe is recorded like any owner answer ([chapter 5](05-state-and-durability.md)).

### Reaching it (D24, D33)

Through **Tailscale**: a private network between the owner's phone and the Pi, free for personal use. Nothing is exposed to the internet. **HQ serves the Web App itself**: a static Next.js build (no server-side rendering), on the same address as its API, published to the tailnet with Tailscale Serve. Tailscale Serve strips any identity headers a request arrives with and adds its own (`Tailscale-User-Login`), so HQ checks in one middleware that the caller is the owner.

The Web App is mostly for watching. Its few writes (answering a Blocker, changing a Product Question's default, demo comments, swipes) are real actions on the Pi, which is why only the owner's devices can reach it.

**Other web pages cannot act as the owner.** Tailscale Serve adds the identity header to every request from the owner's device, whichever page made it. So a web page the owner opens could, without more checks, send a request to HQ's address and swipe a card, or open the live stream and read it. HQ therefore:

- requires the `Origin` header to equal the Web App's own address on every request that changes something and on every WebSocket connection;
- accepts writes only as JSON with a custom header, which a browser will not send cross-site without asking HQ first;
- changes nothing on a GET.

Spike S5 tries a cross-site write and a cross-site WebSocket.

**Text written by agents.** Blocker text, cards, pane tails and Pushover messages carry what an agent wrote, and an agent can be steered by text it read. So agent text is labelled as such and shown without live links; a Blocker offers structured options only and never asks for a secret or for a command to run; repair commands (such as a login line) are written by HQ alone.

Weighed and set aside:

- **A Vercel-hosted front end calling the Pi over Tailscale** (the owner's Pi research, Q05; set aside on 9 December 2026, D33). It works and strangers still cannot reach the API, but it buys little (the page would load while the Pi is off, empty) and adds four risks: no server-side rendering (Vercel's servers are not on the tailnet); Chrome's local-network protection may block or prompt for a public site calling a tailnet address (untested); the front end and HQ deploy separately and can mismatch; and a compromised Vercel account or build would run its code on the owner's own device, inside the tailnet, as the owner. The same static build can move to Vercel later in a few hours.
- **Cloudflare Tunnel and Access**: it moves nothing off the Pi, and would put HQ, which controls Docker, on the internet behind one login policy; it also needs a domain.
- **Home Wi-Fi only**: useless on a walk.

### Notifications (D40)

Two kinds of Pushover. **Needs you**, always with the repair: a Blocker (again after 12 hours, then daily while open), anything waiting on the owner (a login expired, the CI budget reached, a credential refused, with the exact command), a stuck run with HQ's summary, a token expiring within 7 days ([chapter 12](12-states.md)), and "the Interviewer is waiting" with the attach command. **It's live**, when a Release is deployed, with Looks good and Something's wrong buttons (an owner fix request, D56). The same items appear on Needs you.

### Mockup

A private mockup of Pulse, Needs you, Run map and Agents (drawn before D40 cut the Agents view; sample data from a Finish Line run): https://claude.ai/artifact/VnPSt13GaMKs42rLnd74uk. Dark, mobile first, one colour per state; clickable in Play: the Blocker card, the Step beads (round = agent Step, square = machine Step) and each agent's Peek. The owner liked the look on 9 December 2026.


**Still to prove** on the real machine, in [chapter 21](21-spikes.md): S5 (the phone over Tailscale, cross-site requests).

### Later (after the two apps)

Animated flows, a timeline replay of a run, diagrams of the Phases lighting up, 3D, several projects at once, analytics dashboards.

## Why this and not something else

- **A read-only board, answering in chat**: simpler, but the owner would need a second tool to answer a Blocker, and answers would not be events.
- **Six views in version 1** (Pulse, Needs you, Run map, Agents, Decisions, Findings and costs; 9 December 2026): cut to three the same day in design review 3 (D40). Two were not drawn yet, check yield serves the lighter mode that is itself Later, and Peek duplicated attaching to Herdr.
- **The ultra-visual version first**: the owner's wish, but it would be designed before the data is proven, and redrawn.

## Example

On a walk, a Pushover arrives: "Finish Line needs you: 1 decision". The owner opens Pulse (amber: waiting for you), taps Needs you, reads the Blocker (the GitHub App needs a production callback URL the agent cannot set), sets it in GitHub, taps "Done". The run continues; Pulse turns blue.

## For visuals

- The Pulse view as a large coloured ring with one word in it, the Run map as bead tracks under it.
