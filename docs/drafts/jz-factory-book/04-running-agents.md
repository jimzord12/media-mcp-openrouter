---
chapter: 4
title: Running agents
status: agreed
decisions: [D2, D4]
updated: 2026-12-08
---

# 4. Running agents

## The problem

Agents must be visible, swappable and restartable. Agents hidden inside other agents (sub-agents) cannot be seen by Herdr, cannot run on a different engine from their parent, and vanish from any live view.

## How it works

**Roles and who starts whom.** Something (a person, a script, later HQ) starts a **Manager** with a **Release Batch**. The Manager starts a **Team lead** for each Milestone. Each Team lead starts its **Engineers** (Implementer, Tester, Referee, and the others) for each Task.

**Every agent is a Herdr pane** (D4), never a sub-agent:

```
Workspace  = one Release Batch      (its directory is the product repo)
 ├─ Tab "manager"     → Pane: Manager
 ├─ Tab "M1 <name>"   → Panes: Team lead │ Implementer │ Tester │ Referee …
 └─ Tab "M2 <name>"   → Panes: Team lead │ …
                        (each Engineer's pane opens in its Task's worktree)
```

A Team lead starts an Engineer with `herdr agent start`, waits with `herdr agent wait`, and reads the Engineer's report from a file the Engineer writes, not from the pane's text.

**Engines are configured, not assigned.** A file in `.factory/` says which Agent Harness, model and effort run where. It resolves from a default, to a Phase, to a Stage, with an optional role override inside a Stage. There is no per-Step setting: a Step is done by one role, so the role override covers it.

```yaml
# .factory/engines.yaml (sketch)
default:  { harness: claude, model: opus,        effort: medium }
phases:
  planning: { effort: high }
stages:
  review:   { harness: codex,  model: gpt-6.2-sol, effort: xhigh }
  build:
    roles:
      tester: { harness: codex, model: gpt-6.2-sol, effort: high }
```

`jzf doctor` checks that each harness is installed and each model name is valid for it.

## Why this and not something else

- **Panes, not sub-agents.** Panes are visible to Herdr and HQ, can run any engine, and survive a client disconnect. Sub-agents were simpler to start, but are invisible and tied to their parent's engine. Engineers were first planned as sub-agents, then moved to panes on 8 December 2026 because a reliable live view matters most.
- **Workspace per Release Batch, Tab per Milestone.** It mirrors the factory, so the owner knows where to look when attaching from a phone. One Tab per batch would crowd ten or more panes together.
- **No per-Step engine config.** Dozens of entries would sprawl, and mixing engines inside a Stage makes before-and-after comparisons noisy.
- **Configuration file for engines.** An earlier preference (4 December 2026) was "instructions, not config files". For engines, the owner chose a config file: it is data that changes per project and per experiment.

## Example

The tester role in Build runs on Codex while the Implementer runs on Claude Code. Two different engines writing the code and the blind tests are less likely to share the same blind spot.

## For visuals

- The Workspace, Tab and Pane tree as nested boxes, panes lighting up as agents work.
- A dial per Stage showing harness, model and effort.
