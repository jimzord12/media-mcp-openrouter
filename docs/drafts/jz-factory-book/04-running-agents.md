---
chapter: 4
title: Running agents
status: agreed
decisions: [D2, D4, D23, D27, D31, D34, D37]
updated: 2026-12-09
---

# 4. Running agents

## The problem

Agents must be visible, swappable and restartable. Agents hidden inside other agents (sub-agents) cannot be seen by Herdr, cannot run on a different engine from their parent, and vanish from any live view.

## How it works

**Roles and who starts whom.** `jzf init` starts the **Interviewer** for Discovery. When the Product Brief is approved, `jzf` starts the **Architect** for Planning and the **Manager** of the first **Release Batch**, which examines and approves the spec and the map, then runs that batch. That first Manager is started with Planning and Release Batch 1 together; no batch exists until Planning's Slicing. Each later Release Batch gets its own Manager, started by `jzf next`. In version 1 the Release's last Step runs it for a planned batch, and the user's "Start next batch" button in the Web App runs it for waiting Work Requests (chapter 16). `jzf next` starts the next planned batch's Manager if one exists; otherwise, on the user's button, it starts the Interviewer for the waiting Work Requests, then the Architect, then the new batch's Manager; it refuses while another batch still has Steps open (the calling batch's own Next Batch Step does not count). The Interviewer and the Architect start their own Reviewers. The Manager starts a **Team lead** for each Milestone, and one for the Release. Each Team lead starts its **Engineers** (Implementer, Tester, Referee, and the others) for each Task.

**Every agent is a Herdr pane inside a container** (D4, D27; the one exception: Discovery's detached part, which runs in a Claude Code cloud session outside the Pi, D23), never a sub-agent. The container is the physical boundary; inside it, Herdr's layout mirrors the factory:

```
Container "<project>-plan"    (created by jzf init)        Herdr: Workspace "project"
 ├─ Tab "discovery"   → Panes: Interviewer │ Reviewer
 └─ Tab "planning"    → Panes: Architect │ Reviewer │ Scout

Container "<project>-<batch>" (one per Release Batch)      Herdr: Workspace "<batch>"
 └─ Tab "manager"     → Pane: the batch's Manager
                        (the first batch is "<project>-batch-1" until Slicing names it)

Container "<project>-<batch>-m1" (one per Milestone, and one for the Release)
 └─ Tab "M1 <name>"   → Panes: Team lead │ Implementer │ Tester │ Referee …
                        (each Engineer's pane opens in its Task's worktree)
```

Each container has its own Herdr server, its own clone of the repository (worktrees inside it for parallel Tasks), its own `/exchange` mailbox and its own provider login. Agents in one container share files, processes and credentials: they are one trust domain, so no deploy secret ever enters a container.

**How an agent is started.** Every start goes through HQ (D27). The Manager runs `jzf start milestone M1`; HQ checks the rules, creates M1's container from the pinned image, and starts the Team lead in it. The Team lead runs `jzf start engineer implementer --task 3`; HQ runs `herdr agent start` in that same container, so it counts every agent. The Team lead waits with `jzf wait` and reads the Engineer's report from a file the Engineer writes, not from the pane's text. The owner attaches to any container's Herdr with `docker exec -it <container> herdr`, for an interview or in an emergency.

**Logins: a few slots, reused (D37).** Containers never share one writable login. The owner logs Claude Code in once into each of a few **login slots** (persistent volumes; about three in version 1, as many as the containers that may run at once), at Pi setup. HQ mounts a free slot into each container it creates and never mounts one slot into two live containers; admission counts free slots. If gate G4 shows that several slots cannot stay logged in, version 1 runs with one slot, used by one container at a time.

**Lifecycle.** Nothing stays up longer than it is needed, on a Pi with 8 GB:

| What | Stopped or removed when |
|---|---|
| An Engineer's agent | Its last Step's `jzf step finish`, or the Team lead's `jzf stop` |
| A Milestone's container | Stopped after Merge and Cleanup; its workspace deleted once Records are pushed, after a short retention |
| The Release's container | After Release Close |
| A Release Batch's container | After Next Batch |
| The project container (`<project>-plan`) | Stopped when Planning ends; started again by `jzf next` for waiting Work Requests |
| A container waiting on the owner for more than 12 hours | Stopped; recreated when the owner answers (chapter 3's restore) |

Each start and stop is a runtime event.

**Caps.** HQ admits a new container or agent only when the Pi has room: free memory above a reserve, no memory pressure, enough disk, a healthy temperature, and the provider's usage window open. Version 1 starts with one Release Batch, one Milestone at a time and one or two Engineers (about four to five agents in all); more only after measuring. Each container has hard limits on memory, CPU and processes, so one runaway cannot starve the Pi.

**Engines are configured, not assigned.** A file in `.factory/` says which Agent Harness, model and effort run where. It resolves from a default, to a Phase, to a Stage (keyed by Phase, as in `delivery.review`, because Stage names such as Close repeat), with an optional role override inside a Stage. There is no per-Step setting: a Step is done by one role, so the role override covers it.

In version 1 the file sets `harness: claude` everywhere (chapter 9). The sketch below shows what it allows after version 1:

```yaml
# .factory/engines.yaml (sketch, after version 1)
default:  { harness: claude, model: opus,        effort: medium }
phases:
  planning: { effort: high }
stages:
  delivery.review: { harness: codex, model: gpt-6.2-sol, effort: xhigh }
  delivery.build:
    roles:
      tester: { harness: codex, model: gpt-6.2-sol, effort: high }
```

`jzf doctor` checks that each harness is installed and each model name is valid for it.

## Why this and not something else

- **Panes, not sub-agents.** Panes are visible to Herdr and HQ, can run any engine, and survive a client disconnect. Sub-agents were simpler to start, but are invisible and tied to their parent's engine. Engineers were first planned as sub-agents, then moved to panes on 8 December 2026 because a reliable live view matters most.
- **Containers per Release Batch and per Milestone (D27, 9 December 2026).** The first version of this chapter had one Herdr server on the host with a Workspace per Release Batch and a Tab per Milestone, and agents starting agents themselves. The layout survives inside the containers, so the owner still knows where to look; the boundary moved to Docker so that unattended agents cannot reach the Pi, other projects or each other's Milestones, and HQ can hold the caps.
- **No per-Step engine config.** Dozens of entries would sprawl, and mixing engines inside a Stage makes before-and-after comparisons noisy.
- **Configuration file for engines.** An earlier preference (4 December 2026) was "instructions, not config files". For engines, the owner chose a config file: it is data that changes per project and per experiment.

## Example

After version 1: the Tester role in Build runs on Codex while the Implementer runs on Claude Code. Two different engines writing the code and the blind tests are less likely to share the same blind spot.

## For visuals

- The Workspace, Tab and Pane tree as nested boxes, panes lighting up as agents work.
- A dial per Stage showing harness, model and effort.
