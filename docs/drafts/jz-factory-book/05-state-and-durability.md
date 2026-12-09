---
chapter: 5
title: State and durability
status: agreed
decisions: [D3, D30, D32, D37]
updated: 2026-12-09
---

# 5. State and durability

## The problem

A long run on a small machine will meet reboots, crashes, usage-limit pauses, and one day a dead machine. On a Raspberry Pi the part most likely to die is the microSD card it boots from. The factory must lose as little as possible and resume by itself. It also has two very different kinds of facts to keep: what the work produced, and what the machine is doing right now. One store cannot serve both well.

## How it works

**Two kinds of events, two roads (D30).**

| | Work records | Runtime events |
|---|---|---|
| What | What the work produced: a Step started or finished (with its tokens and cost), a review verdict, a decision, a finding, a story entry | What the machine is doing: a container started or stopped, out of memory, a start asked for and allowed or refused, admission waiting, an agent blocked, a usage limit and the wake after it, a login expired, a CI run asked for and its result, HQ restarted and reconciled |
| How often | Tens per Milestone | About a hundred an hour |
| Who writes them | The agent, through `jzf` | HQ, as it sees Docker's event stream, Herdr's socket and GitHub's API |
| Where the truth lives | `.factory/events/<step-instance>.jsonl` in the product's repository (one file per Step instance, so merges never conflict), **in the same commit as the Step's work** (D3) | HQ's SQLite database on the Pi |
| How they reach GitHub | Pushed with the code, at once | Through the outbox, in batches, to the factory's private **ops log** |
| If the SD card dies | Nothing lost | At most the last batch interval; HQ rebuilds what is running from Docker and GitHub |

```mermaid
flowchart LR
    Agent["Agent: jzf step finish"] -->|one commit with the work| Prod[".factory/events/*.jsonl in the product repo: truth about the work"]
    Seen["HQ sees Docker, Herdr, GitHub"] -->|one local transaction| DB["HQ's SQLite on the Pi: truth about what is running"]
    DB -->|exportable rows, every 15 min| Ops["Factory ops log on GitHub: ops/YYYY-MM.jsonl"]
    Prod -->|read on start and every few minutes| DB
    DB --> Web["Web App"]
    DB -. "optional switch" .-> Cloud["Turso Cloud"]
```

**The tick is a Step.** When a Step completes, its work and its work record are committed and pushed together. A Step that produces no file (a review verdict, a decision) still commits its record.

**HQ's database.** One SQLite file (libSQL, so cloud sync stays possible) on the Pi. It holds the current state (each container, agent, lease, queue) and the history of runtime events. It also mirrors the work records from the product repositories for fast queries; for those it is a cache, rebuilt from Git when HQ starts. HQ is its only writer.

**The outbox.** Not a separate place: it is the runtime events whose `exported_at` is still empty. When HQ sees something happen, it changes the current state and adds the event in one local transaction, so both happen or neither does. An exporter wakes every 15 minutes, and only if there is something new: it takes every unsent event in order, appends them as JSON lines to the month's file in a local clone of the ops log, commits once and pushes. When the push succeeds it marks them sent; when it fails they wait for the next round. Each event has a unique ID, so one sent twice after a crash is recognised. The outbox never waits for GitHub. Finishing a Step does: its push is part of `jzf step finish`, and while GitHub is down the Step waits (`waiting: external (push)`, chapter 12), with its work only on the card.

**What is exported.** Only events worth keeping: container lifecycle, out of memory, starts allowed and refused, admission waits, usage limits and wakes, logins expired, CI runs and results, failed pushes after all retries, HQ's reconciliations, an agent blocked for more than 10 minutes. Heartbeats, every flicker of an agent's state, and metrics samples stay on the Pi.

**Limits: nothing grows forever.** The numbers are starting defaults, tuned by measurement.

| Where | Limit |
|---|---|
| The outbox | Empties at every successful push. A Pushover warning when the oldest unsent event is over 1 hour old; critical at 24 hours or 10,000 events. Never dropped silently: when the disk is tight, HQ admits no new work and the queue waits |
| Runtime history in SQLite | Full detail for 30 days, then one summary row per day |
| Heartbeats | Not history: one "last seen" field, overwritten |
| Metrics samples | 7 days, then the daily summary |
| The ops log | One file per month; about 60 KB a day, some 20 MB a year |
| Work records | Tens per Milestone, in each product's repository; no limit needed |

**After a reboot.** Containers are not restarted by Docker on their own. HQ starts, rebuilds the work-record cache from Git, compares its runtime state with what Docker and GitHub report (reconciliation), recreates every container whose project, Release Batch, Milestone or Release is open, and restores the standing roles (chapter 3, D37). A Step that was running runs again from its last commit; the turn that was running is lost, so every Step must be safe to run again.

**A dead machine or SD card.** The work is on GitHub to the last finished Step; the runtime history to the last batch. A fresh install restores HQ and rebuilds both: HQ learns which projects it manages from a project registry kept in the ops log; the owner logs each login slot in again and enters HQ's Doppler token again. Uncommitted work in a container's workspace is lost; that loss is recorded, not hidden.

**What the owner writes in the Web App.** Blocker answers, changed Product Question defaults, demo comments and "Start next batch" land in HQ's SQLite, and are exported in the next ops-log batch at the latest. They become work records when an agent consumes them: the Manager commits an answer as a decision on its next Step; the Interviewer commits demo comments as Work Requests when Discovery starts. So a dead card loses at most the last batch interval of them.

## Why this and not something else

| Option | Why not chosen |
|---|---|
| Git as the truth for everything (D3 as first written, 8 December 2026) | Runtime events come by the hundred an hour; Git would become a queue with hundreds of commits an hour. Kept for work records only |
| SQLite as the authority for everything, with batched export (the Pi blueprint, §6.1) | One writer and the simplest scheduler, but a dead SD card would lose the work's record since the last export, and Discovery in a cloud session (D23) would need another way in |
| Turso as the truth | A Step's Git commit and its database write would be two separate acts that can disagree after a crash; it also needs an account at init. Stays an optional switch |
| **Split by kind** | Chosen on 9 December 2026 (D30): each kind gets the store that suits it; the work survives a dead card; the runtime record never blocks on GitHub |

Private repositories (chapter 2) mean the event log and the ops log can hold costs and decisions safely.

## Example

At 14:02:07 Docker reports that Milestone M1's container was killed for lack of memory during `pnpm install`. In one transaction HQ marks M1 "out of memory" and adds event 48213, unsent. It recreates M1's container at the Step's last commit. GitHub is down until 14:20, so the 14:15 export fails and nothing changes. At 14:30 the exporter appends nine events to `ops/2026-12.jsonl` in one commit, and marks them sent. Task 5's work records were never at risk: the last one was pushed with its code at 13:58. Had an Implementer finished a Step at 14:10, its Step would have waited for the push until 14:20.

## For visuals

- Two roads leaving a Pi: a narrow, solid one where each bead is a commit carrying code and its record to the product repository; a wider one where small envelopes pile in a tray and leave in a bundle every 15 minutes for the ops log. A lightning bolt hits the Pi: the solid road is untouched, the tray loses only its last few envelopes.
