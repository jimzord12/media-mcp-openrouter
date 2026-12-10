---
chapter: 5
title: State and durability
status: agreed
decisions: [D3, D23, D30, D37, D40]
updated: 2026-12-10
---

# 5. State and durability

> 🏭 **Factory Floor**: how the factory builds and maintains projects.

## The problem

A long run on a small machine will meet reboots, crashes, usage-limit pauses, and one day a dead machine. On a Raspberry Pi the part most likely to die is the microSD card it boots from. The factory must lose as little as possible and resume by itself. It also has two very different kinds of facts to keep: what the work produced, and what the machine is doing right now. One store cannot serve both well.

## How it works

**Two kinds of events, two roads (D30).**

| | Work records | Runtime events |
|---|---|---|
| What | What the work produced: a Step started or finished (with its tokens and cost), a review verdict, a decision, a finding | What the machine is doing: a container started or stopped, out of memory, a start asked for and allowed or refused, an agent blocked, a usage limit and the wake after it, a login expired, a CI run asked for and its result, HQ restarted and reconciled |
| How often | Tens per Milestone | About a hundred an hour |
| Who writes them | The agent, through `jzf` | HQ, as it sees Docker's event stream, Herdr's socket and GitHub's API |
| Where the truth lives | `.factory/events/<step-instance>.jsonl` in the product's repository (one file per Step instance, so merges never conflict), **in the same commit as the Step's work** (D3) | HQ's SQLite database on the Pi |
| How they reach GitHub | Pushed with the code, at once | They do not: they stay on the Pi |
| If the SD card dies | Nothing lost | Lost; HQ rebuilds what is running from Docker and GitHub |

```mermaid
flowchart LR
    Agent["Agent: jzf step finish"] -->|one commit with the work| Prod[".factory/events/*.jsonl in the product repo: truth about the work"]
    Seen["HQ sees Docker, Herdr, GitHub"] -->|one local transaction| DB["HQ's SQLite on the Pi: truth about what is running"]
    Prod -->|read on start and every few minutes| DB
    DB --> Web["Web App"]
    DB -. "optional switch" .-> Cloud["Turso Cloud"]
```

**The tick is a Step.** When a Step completes, its work and its work record are committed and pushed together. A Step that produces no file (a review verdict, a decision) still commits its record.

**HQ's database.** One SQLite file (libSQL, so cloud sync stays possible) on the Pi. It holds the current state (each container, agent, lease (a time-limited claim on a Step), queue) and the history of runtime events. It also mirrors the work records from the product repositories for fast queries; for those it is a cache, rebuilt from Git when HQ starts. HQ is its only writer.

**Runtime events stay on the Pi.** When HQ sees something happen, it changes the current state and adds the event in one local transaction, so both happen or neither does. Runtime history is diagnostics: the work, its tokens and its costs are already safe in Git as work records, and HQ rebuilds what is running from Docker and GitHub. So version 1 exports nothing (D40). Finishing a Step still needs GitHub: its push is part of `jzf step finish`, and while GitHub is down the Step waits (`waiting: external (push)`, [chapter 12](12-states.md)), with its work only on the card.

**Limits: nothing grows forever.** Runtime events are deleted after 30 days. Heartbeats are not history and never reach the card: HQ keeps each agent's "last seen" in memory only; a heartbeat written to SQLite each second would wear the card for data that means nothing after a restart. Work records are tens per Milestone, in each product's repository, and need no limit.

**After a reboot.** Containers are not restarted by Docker on their own. HQ starts, rebuilds the work-record cache from Git, compares its runtime state with what Docker and GitHub report (reconciliation), recreates the control container of the active project and the work container of each open Milestone, and restores the standing roles ([chapter 3](03-components.md), D37). A Step that was running runs again from its last commit; the turn that was running is lost, so every Step must be safe to run again. There is no battery backup, so a power cut can also damage Docker's own files on the card; spike S6 pulls the plug mid-run and writes the recovery into the runbook.

**A dead machine or SD card.** The work is on GitHub to the last finished Step; the runtime history is lost. A fresh install restores HQ; the owner re-registers each project with `jzf adopt <repo>`, which rebuilds the work records from Git, logs each login slot in again, and enters HQ's Doppler token again. Uncommitted work in a container's workspace is lost; that loss is recorded, not hidden. A card that is lost or stolen, or dead and leaving the house, also holds credentials: the runbook's revoke list is in [chapter 20](20-pi-infrastructure.md).

**What the owner writes in the Web App.** Blocker answers, changed Product Question defaults and demo comments land in HQ's SQLite. A Blocker answer becomes a work record when the Manager commits it as a decision on its next Step. Changed defaults and demo comments are notes for the owner to read (version 1 has no Feedback Phase); `jzf report` lists them. A dead card loses those not yet consumed; the owner gives them again.

**Still to prove** on the real machine, in [chapter 21](21-spikes.md): S6 (power cut), S23 (durability).

## Why this and not something else

| Option | Why not chosen |
|---|---|
| Git as the truth for everything (D3 as first written, 8 December 2026) | Runtime events come by the hundred an hour; Git would become a queue with hundreds of commits an hour. Kept for work records only |
| SQLite as the authority for everything, with batched export (the Pi blueprint's event journal: every event written to SQLite on the Pi and exported to GitHub in batches) | One writer and the simplest scheduler, but a dead SD card would lose the work's record since the last export, and Discovery in a cloud session (D23) would need another way in |
| Turso as the truth | A Step's Git commit and its database write would be two separate acts that can disagree after a crash; it also needs an account at init. Stays an optional switch |
| **Split by kind** | Chosen on 9 December 2026 (D30): each kind gets the store that suits it; the work survives a dead card |
| Split by kind, with the runtime events exported to a private ops log on GitHub through an outbox every 15 minutes (D30 as first written, 9 December 2026) | Cut the same day in design review 3 (D40): it protected only diagnostics against a dead card, at the cost of an exporter, alarms and one more repository. On the Later list |

Private repositories ([chapter 2](02-constraints.md)) mean the event log can hold costs and decisions safely.

## Example

At 14:02:07 Docker reports that Milestone M1's container was killed for lack of memory during `pnpm install`. In one transaction HQ marks M1 "out of memory" and adds event 48213. The Step's attempt ends, and it reruns from its last commit ([chapter 12](12-states.md)'s ladder). GitHub is down until 14:20. Task 5's work records were never at risk: the last one was pushed with its code at 13:58. Had an Implementer finished a Step at 14:10, its Step would have waited for the push until 14:20.

## For visuals

- Two kinds of beads: solid ones, each a commit carrying code and its record to the product repository; light ones, notes the Pi keeps for itself. A lightning bolt hits the Pi: the solid road is untouched, the light notes are gone, and the Pi rebuilds what is running from what it sees.
