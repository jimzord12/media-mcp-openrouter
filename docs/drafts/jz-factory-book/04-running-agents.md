---
chapter: 4
title: Running agents
status: agreed
decisions: [D2, D4]
updated: 2026-12-09
---

# 4. Running agents

## The problem

Agents must be visible, swappable and restartable. Agents hidden inside other agents (sub-agents) cannot be seen by Herdr, cannot run on a different engine from their parent, and vanish from any live view.

## How it works

**Roles and who starts whom.** `jzf init` starts the **Interviewer** for Discovery. When the Product Brief is approved, `jzf` starts the **Architect** for Planning and the **Manager** of the first **Release Batch**, which examines and approves the spec and the map, then runs that batch. That first Manager is started with Planning and Release Batch 1 together; no batch exists until Planning's Slicing. Each later Release Batch gets its own Manager, started by `jzf next`. In version 1 the Release's last Step runs it for a planned batch, and the user's "Start next batch" button in the Web App runs it for waiting Work Requests (chapter 16). `jzf next` starts the next planned batch's Manager if one exists; otherwise, on the user's button, it starts the Interviewer for the waiting Work Requests, then the Architect, then the new batch's Manager; it refuses while another batch still has Steps open (the calling batch's own Next Batch Step does not count). The Interviewer and the Architect start their own Reviewers. The Manager starts a **Team lead** for each Milestone, and one for the Release. Each Team lead starts its **Engineers** (Implementer, Tester, Referee, and the others) for each Task.

**Every agent is a Herdr pane** (D4; the one exception: Discovery's detached part, which runs in a Claude Code cloud session outside Herdr, D23), never a sub-agent:

```
Workspace  = the project            (created by jzf init)
 ├─ Tab "discovery"   → Panes: Interviewer │ Reviewer
 ├─ Tab "planning"    → Panes: Architect │ Reviewer │ Scout
 └─ Tab "manager"     → Pane: the current batch's Manager

Workspace  = one Release Batch      (created when its Manager starts it)
 ├─ Tab "M1 <name>"   → Panes: Team lead │ Implementer │ Tester │ Referee …
 ├─ Tab "M2 <name>"   → Panes: Team lead │ …
 └─ Tab "release"     → Panes: Team lead │ …
                        (each Engineer's pane opens in its Task's worktree)
```

A Team lead starts an Engineer with `herdr agent start`, waits with `herdr agent wait`, and reads the Engineer's report from a file the Engineer writes, not from the pane's text.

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
- **A project Workspace, then a Workspace per Release Batch with a Tab per Milestone.** It mirrors the factory, so the owner knows where to look when attaching from a phone. One Tab per batch would crowd ten or more panes together.
- **No per-Step engine config.** Dozens of entries would sprawl, and mixing engines inside a Stage makes before-and-after comparisons noisy.
- **Configuration file for engines.** An earlier preference (4 December 2026) was "instructions, not config files". For engines, the owner chose a config file: it is data that changes per project and per experiment.

## Example

After version 1: the Tester role in Build runs on Codex while the Implementer runs on Claude Code. Two different engines writing the code and the blind tests are less likely to share the same blind spot.

## For visuals

- The Workspace, Tab and Pane tree as nested boxes, panes lighting up as agents work.
- A dial per Stage showing harness, model and effort.
