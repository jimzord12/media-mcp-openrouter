---
chapter: 19
title: "Bootstrap: from this repository to slice 1"
status: draft
decisions: [D25, D27, D28, D29, D36, D40, D47, D55]
updated: 2026-12-10
---

# 19. Bootstrap: from this repository to slice 1

> 🏗️ **Shipyard**: how the factory itself is built and maintained.

## The problem

The factory's design, and the lessons of running the first factory, live in the Media MCP repository: this book, the friction inbox, a Release Batch's Manager decisions and agent costs. A new repository that starts empty would lose them. And the Docker-first design (D27) rests on four assumptions no one has tested on the Pi: that containers are isolated, that Claude Code stays logged in to the owner's subscription inside a container, that Herdr works inside containers, and that the phone reaches HQ over Tailscale. If one fails, the architecture changes. Finding that out after weeks of building HQ would be the half-finished pattern [chapter 18](18-roadmap.md) exists to prevent.

## How it works

Four steps, in order:

| # | Step | Done when |
|---|---|---|
| 1 | **Create the factory's repository** (its name is [chapter 7](07-open-questions.md)'s last item before building) | The repository exists, private, with this book as its first docs |
| 2 | **Migrate what was learned** | The book, the Pi infrastructure blueprint, the machinery friction inbox, and the lessons distilled from the Media MCP batches (Manager decisions, agent costs, the cloud-session notes) are in the new repository. Lessons are distilled into one file, not copied raw. If the repository may go public, host-specific values (the tailnet name, the home network's ranges in the firewall rules, hostnames) stay in `.local/` or a private ops note, and the Pirates protocol goes in as notes in the owner's words, not as copies of company material |
| 3 | **Set up the way of working, review the plan, decompose it** | The factory's repository is built the traditional way, with structure (D36): plain Backlog.md, Addy Osmani's Agent Skills and Claude Code, with the owner's Pirates protocol adopted only as it already runs, with no design work; an agent may read the owner's recent projects for inspiration. **Budget: 4 owner hours** (D40). The roadmap ([chapter 18](18-roadmap.md)) is checked against the migrated lessons, and slice 0 is broken into Milestones and Tasks in Backlog.md, each Task with 3 to 5 acceptance criteria and a story entry when done. Every item on [chapter 9](09-version-1-scope.md)'s Later list becomes a backlog task tagged `someday`, so nothing cut is forgotten. **Automatic pull-request review (D55):** the Claude Code Action reviews every pull request into the factory's repository, so code the owner's sessions write gets an independent second reader. It runs only on the owner's own pull requests (never one from a fork or a stranger, which would spend the owner's allowance and reach the token), and its token is a repository secret (setup to verify when installed) |
| 4 | **Slice 0: the tracer bullet** (D28) | The thin path below runs end to end |

**The tracer bullet.** One thin path through the whole Pi infrastructure, with no factory logic:

```
phone (Tailscale) → HQ stub on the Pi: one "Start" button
  → HQ starts one container (pinned image, non-root, internet only, no Docker socket)
  → Herdr inside it starts one Claude Code agent, logged in to the owner's subscription
  → the agent edits a README in a scratch repository and commits, inside the container
  → its `jzf` drops the commit as a bundle in the `/exchange` mailbox; HQ has the
    Git keeper push it (the agent holds no token, D47)
  → HQ records each event in SQLite
  → the phone, polling HQ, sees "done"
  → the Pi reboots; HQ comes back and shows the same state
```

**Done when:**

- the path runs twice in a row from the owner's phone on mobile data;
- the Git keeper pushes from a bundle, with the agent holding no GitHub token;
- it survives a reboot;
- the spikes slice 0 owns have run ([chapter 21](21-spikes.md#slice-0-the-tracer-bullet)): the Pi after a power cut (S6), the image on ARM64 (S20), isolation (S3), the login in a container (S1), Herdr (S2), the phone (S5), no dialogs at start (S13), memory limits enforced (S17), revoking a login (S19), and a first look at a real usage limit (S16).

It also tries the mailbox and the Git keeper in their simplest form. Nothing else: no CI run, no notification, no export, since none of them is a risk that could change the architecture. The other spikes (caches, CI, durability drills, load, operations) wait for the slices that need them.

**Two budgets, whichever runs out first (D29):**

- **About 20 hours of the owner's own time:** the firewall test matrix, two image builds, a 48-hour login soak and the spikes ([chapter 18](18-roadmap.md)).
- **About one weekly allowance** of the engine's plan in agent usage.
- Both are starting guesses, not measurements. A small table, one row per working session (date, the owner's hours, the share of the allowance used), tracks them.
- Why two: a calendar week would be a poor measure, because the owner's hours vary; and agent usage alone would miss the hands-on work (flashing the card, Tailscale on the phone, logging Claude Code in inside a container), which is where infrastructure eats evenings.
- When a budget runs out, the owner and the co-founder look at which spike failed and decide whether the design changes; the slice does not quietly grow.

**Not thrown away.** The HQ stub, the worker image, the firewall rules and the Git keeper become the starting points of slices 2 and 3.

## Why this and not something else

- **The first factory builds the new one** (the option not chosen in D36). Proven, but heavy: in Release Batch `v1-shared-service` a Milestone cost about $100 and one repair of the factory itself took 121 agents; agents outrunning the owner is the risk the Story exists for; and slice 0 is mostly hands-on work no agent can do. A hybrid (by hand to slice 3, then the first factory) stays open, to decide with evidence.

- **Template first (slice 1 before the infrastructure).** [Chapter 18](18-roadmap.md) put the golden-path template first (D25) as the riskiest part. That was before the Docker-first design. The template does not touch the Pi, and its risk does not change the architecture; a failed subscription-login gate does. Changed on 9 December 2026 (D28).
- **The blueprint's full stages 0 to 6 first.** Every gate before any factory code: thorough, but weeks of infrastructure with nothing to show.
- **A smaller slice 0 budget.** Slice 0 first had 12 owner hours; design review 4 judged that optimistic and it became about 20 (D29).
- **A fresh repository with only the book.** Simpler, but the friction inbox and the batch records are the only real evidence of how the factory behaves.

## Example

Day 3 of slice 0. The container starts and Herdr runs, but Claude Code asks to log in again after each container restart. Spike S1 is failing. The owner takes [chapter 7](07-open-questions.md)'s open decision on S1's fallback with the evidence in hand (a long-lived headless login token, the Manager's mid-Milestone Steps run in the work container, or stopping and resuming standing roles), and the choice is recorded before any of HQ's scheduler is written on the wrong assumption.

## For visuals

- A bullet's dotted path through seven boxes (phone, HQ, container, Herdr, agent, GitHub, phone again), each box lighting green as the gate behind it passes; a red box stops the bullet and opens a "decide" card.
