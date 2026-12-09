---
chapter: 5
title: State and durability
status: agreed
decisions: [D3]
updated: 2026-12-09
---

# 5. State and durability

## The problem

A long run on a small machine will meet reboots, crashes, usage-limit pauses, and one day a dead machine. The factory must lose as little as possible and resume by itself.

## How it works

**The tick is a Step.** When a Step completes, its work and its record are committed and pushed together.

- A **reboot**: Herdr restores the layout and resumes supported agent sessions. The turn that was running is lost, so every Step must be safe to run again from its last commit.
- A **dead machine**: at most the Step each running agent was on is lost. Everything else is on GitHub.
- A Step that produces no file (a review verdict, a decision) still commits a record of it.

**Where the truth lives (D3):**

```mermaid
flowchart LR
    Step["A Step finishes"] -->|one commit| Git[".factory/events/*.jsonl in Git: the truth"]
    Git -->|rebuild on start| Cache["HQ's libSQL file: a fast cache"]
    Cache -. "optional switch" .-> Cloud["Turso Cloud (or another provider)"]
    Cache --> Web["Web App"]
```

- The **event log in Git** is the truth: one JSON line per event, written in the same commit as the Step's work.
- HQ's **libSQL** file (SQLite-compatible) is a cache for fast queries. HQ rebuilds it from Git when it starts.
- **Cloud sync** (Turso, or another provider with a generous free tier) is an optional switch. It lets a hosted Web App read the factory while the machine is off.

## Why this and not something else

| Option | Why not chosen |
|---|---|
| SQLite on the machine only | A dead machine loses everything since the last backup |
| Event log in Git, plain SQLite cache | Close; libSQL keeps the door open to cloud sync without a rewrite |
| Turso as the truth | A Step's Git commit and its database write would be two separate acts; after a crash they can disagree. It also needs an account at init |
| **Git as the truth, libSQL cache, optional sync** | Chosen: works with no account, one atomic commit per Step, and sync can be added later |

Private repositories (chapter 2) mean the event log can hold costs and decisions safely.

## Example

The Pi loses power during Task 5's Code Writing. On restart, HQ rebuilds its cache from Git and sees Task 5's Step started but not finished. Herdr resumes the Implementer's session, which runs the Step again from Task 5's last commit.

## For visuals

- A timeline of Steps as beads on a string, each bead a commit; a lightning bolt cuts after one bead, and only the bead in progress is lost.
