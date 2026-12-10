---
chapter: 11
title: Phases
status: agreed
decisions: [D20, D36, D42, D43, D44, D46, D56]
updated: 2026-12-10
---

# 11. Phases

> 🏭 **Factory Floor**: how the factory builds and maintains projects.

## The problem

The first factory has 5 Phases, about 20 Stages and about 85 Steps, and names the owner at about ten kinds of them, from every stack choice to each deploy. The new lifecycle ([chapter 8](08-lifecycle.md)) puts the owner's attention into a first sitting, a short second sitting during the walking skeleton, and rare Blocker Decisions. The Phases must fit that, and the tick is a Step, so every Step must earn its place.

The test for every Phase, Stage and Step: **does it fit the lifecycle, and does it catch defects or only coordinate?** A gate that needs the owner outside the sittings must justify itself.

## How it works

```mermaid
flowchart LR
    D["● 1 Discovery"] -->|"approved Product Brief"| P["2 Planning"]
    P -->|"Approved Spec + Milestone Map"| V["○ 3 Delivery, once per Milestone"]
    D -.->|"verified setup"| V
    V -->|"merged Milestones"| R["○ 4 Release"]
```

● the owner is always needed. ○ only on some paths (a Blocker Decision; the second sitting during the walking skeleton's first Release; the demo, with Looks good or Something's wrong, which after the walking skeleton holds the next batch up to 24 hours, D56).

| Phase | Accepts | Produces | The owner |
|---|---|---|---|
| 1 Discovery | An idea | A Product Brief with the owner's yes; a verified Owner Setup List | The first sitting |
| 2 Planning | The Product Brief (new or changed) | An Approved Spec on the golden path, cut into Release Batches (walking skeleton first), each with its Milestone Map | No one: reviewed by agents, approved by the Manager of the batch it starts (the first one at Brief approval; [chapter 4](04-running-agents.md)) |
| 3 Delivery | One Milestone | That Milestone merged, with its evidence | Only for a Blocker Decision |
| 4 Release | A Release Batch, every Milestone merged | A live version, proven by smoke checks | The second sitting (through Blocker Decisions from the Manager), once, for the walking skeleton; otherwise only for a Blocker (Deploy Approval, Ask first mode only, is on the Later list, D42) |

### What changes from the first factory

| First factory | New | Why |
|---|---|---|
| Planning Intake, Intent Interview, Product Options with the owner | **Discovery**, in the first sitting | One sitting instead of many touches |
| Technical Options and Stack Choices with the owner | Gone: the golden path decides | Agents no longer choose the stack |
| Spec Sign-off and Milestone Map Sign-off by the owner | Approved by the Manager after an agent review | The owner approved the Product Brief; the rest is technical |
| Decomposition, a Phase of its own | A Stage at the end of Planning | Without an owner gate, it is one more Stage, not a hand-over |
| Delivery's 8 Stages (Brief, Research, Build, Harden, Review, Prove, Examine, Close) | Five Stages: Plan, Build, Harden, Review, Close ([chapter 15](15-delivery-flow.md), D20) | The Steps that catch defects stay; the ones that only coordinate became machine Steps or context packs |
| A Pit Stop and Repair after every Milestone, inside the product's run | **Friction Triage at the end of each Release** (below), swiped by the owner (D43); repairs happen in the factory's own repository | A product run never pauses to repair the factory; the factory is a shared package |
| Deploy Approval by the owner | The Manager's Release deploys without asking (D44); Deploy Approval in Ask first mode is on the Later list (D42) | Version 1 runs in Autopilot |
| Feedback from signal lists | Version 1 has no Feedback Phase: it ends at a deployed app, and demo comments are notes. An owner fix request (Something's wrong) becomes a fix Milestone (D56). Feedback, then monitoring, come later | Start simple |

### Friction: from a run to the factory's repository

```mermaid
flowchart LR
    A["Every agent, when its job ends"] -->|"a Friction Report"| I["Friction inbox (in the run's records)"]
    I -->|"end of each Release"| T["Manager: Friction Triage"]
    T -->|"recommend"| R["Review stack: a card for the owner"]
    R -->|"swipe right"| G["GitHub issue in the factory's repository"]
    R -->|"swipe left, or the Manager drops it"| L["Logged in the run's records, with a reason"]
    G --> F["The factory's maintainers fix it there"]
```

- **Who writes:** every agent (Manager, Team leads, Engineers) writes its findings to the friction inbox when its job ends, as in the first factory.
- **When it is triaged:** once, at the end of each Release, when every Milestone's friction is in. Never mid-run.
- **Triage:** the Manager reads each report, checks it, merges duplicates, and asks HQ to search the factory's open issues first (`jzf issue search`, which returns only the numbers of matching issues, never their text, [chapter 6](06-reporting-and-enforcement.md)); a match gets a comment, not a new issue.
- **Recommend, the owner swipes (D43):** the Manager turns each report it keeps into a card in the Web App's Review stack ([chapter 17](17-web-app.md)), with its recommendation. A swipe right makes HQ file the issue; a swipe left drops it with a reason. Nothing is filed without the owner's swipe. Until then, cards wait; nothing in a product run waits for them.
- **Nothing private leaves the product:** an issue describes the factory's problem in general terms, with no product code, names, data or secrets. The product repository is private; the factory's may not be.
- **How the factory itself is built (🏗️ the Shipyard, D46):** not with the factory. Its repository is worked on the traditional way, with structure (D36): the owner with Claude Code, Backlog.md Milestones and Tasks, Agent Skills, and the owner's own delivery system (the Pirates protocol: a long-lived First Mate renewed by succession, Captains for bigger pieces of work called Programs). That avoids the factory repairing itself with itself.

## Why this and not something else

- **Keep the first factory's five Phases and only remove the owner gates**: less change, but Decomposition stays a separate hand-over with nothing to hand over to, and Planning would keep Stages (Option Shaping, Stack Choice) whose only job was to ask the owner.
- **Friction Triage at the start of a Release** instead: the Release's own friction would then wait a whole batch.
- **Repair inside the run** made sense when one project and its factory lived in the same repository. With the factory as a package, fixing it mid-run would change the tool for every project.

## Example

Finish Line: Discovery is a sitting that ends with the brief and a verified setup (GitHub, a GitHub App, Vercel, Neon, an LLM key). Planning writes the spec and cuts two Release Batches: a walking skeleton (sign in with GitHub, list repositories, deployed) and the rest. Delivery runs the skeleton's Milestones; in Release, the Pre-launch Check finds that the GitHub App still sends users to a preview address. Only the owner can change that in GitHub, so the Manager raises a Blocker Decision: the second sitting, ten minutes. Everything after that runs without the owner.

## For visuals

- The four Phases as a loop, Discovery glowing (the owner is there), a small ring on Release for the second sitting, the rest in the dark of "unattended".
