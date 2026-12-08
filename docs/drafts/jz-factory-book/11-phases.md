---
chapter: 11
title: Phases
status: agreed
decisions: [D15, D16]
updated: 2026-12-08
---

# 11. Phases

## The problem

The first factory has 5 Phases, about 20 Stages and about 85 Steps, and names the owner at many of them: picking a batch, the Intent Interview, Product Option Choice, every Stack Choice, the Assumptions Check, Spec Sign-off, Milestone Map Sign-off, each Triage Card, each deploy. The new lifecycle (chapter 8) puts the user's attention into a first sitting, a short second sitting during the walking skeleton, and rare Blocker Decisions. The Phases must fit that, and the tick is a Step, so every Step must earn its place.

The test for every Phase, Stage and Step: **does it fit the lifecycle, and does it catch defects or only coordinate?** A gate that needs the user outside the sittings must justify itself.

## How it works

```mermaid
flowchart LR
    D["● 1 Discovery"] -->|"Product Brief + verified setup"| P["2 Planning"]
    P -->|"Approved Spec + Milestone Map"| V["○ 3 Delivery, once per Milestone"]
    V -->|"merged Milestones"| R["○ 4 Release"]
    R -->|"live version"| F["5 Feedback"]
    F -->|"Work Requests"| P
```

● the user is always needed. ○ only on some paths (a Blocker Decision; the second sitting during the walking skeleton's first Release).

| Phase | Accepts | Produces | The user |
|---|---|---|---|
| 1 Discovery | An idea, or new Work Requests | A Product Brief with the user's yes; a verified Owner Setup List | The first sitting |
| 2 Planning | The Product Brief | An Approved Spec on the golden path, cut into Release Batches (walking skeleton first), each with its Milestone Map | No one: reviewed by agents, approved by the Manager |
| 3 Delivery | One Milestone | That Milestone merged, with its evidence | Only for a Blocker Decision |
| 4 Release | A Release Batch, every Milestone merged | A live version, proven by smoke checks | The second sitting, once, for the walking skeleton; otherwise only for a Blocker |
| 5 Feedback | The live version, the user's comments after the demo | Work Requests | Gives comments when they like |

### What changes from the first factory

| First factory | New | Why |
|---|---|---|
| Planning Intake, Intent Interview, Product Options with the owner | **Discovery**, in the first sitting | One sitting instead of many touches |
| Technical Options and Stack Choices with the owner | Gone: the golden path decides | Agents no longer choose the stack |
| Spec Sign-off and Milestone Map Sign-off by the owner | Approved by the Manager after an agent review | The user approved the Product Brief; the rest is technical |
| Decomposition, a Phase of its own | A Stage at the end of Planning | Without an owner gate, it is one more Stage, not a hand-over |
| Delivery's 8 Stages (Brief, Research, Build, Harden, Review, Prove, Examine, Close) | Kept in spirit, to be slimmed in the Stages pass | The Stages that catch defects stay; the ones that only coordinate shrink |
| A Pit Stop and Repair after every Milestone, inside the product's run | **Friction Triage at the end of each Release** (below); repairs happen in the factory's own repository | A product run never pauses to repair the factory; the factory is a shared package |
| Deploy Approval by the owner | The Manager deploys, by the user's autonomy setting | The user set it at init |
| Feedback from signal lists | Version 1: the user's comments after the demo. Monitoring comes later | Start simple |

### Friction: from a run to the factory's repository

```mermaid
flowchart LR
    A["Every agent, when its job ends"] -->|"a Friction Report"| I["Friction inbox (in the run's records)"]
    I -->|"end of each Release"| T["Manager: Friction Triage"]
    T -->|"forward"| G["GitHub issue in the factory's repository"]
    T -->|"drop, with a reason"| L["Logged in the run's records"]
    G --> F["The factory's maintainers fix it there"]
```

- **Who writes:** every agent (Manager, Team leads, Engineers) writes its findings to the friction inbox when its job ends, as today.
- **When it is triaged:** once, at the end of each Release, when every Milestone's friction is in. Never mid-run.
- **Triage:** the Manager reads each report, checks it, merges duplicates, and searches the factory's open issues first (a match gets a comment, not a new issue).
- **Forward or drop (D16):** the Manager files the issues itself; the Release report lists what was forwarded and what was dropped, one line each.
- **Nothing private leaves the product:** an issue describes the factory's problem in general terms, with no product code, names, data or secrets. The product repository is private; the factory's may not be.
- **How the factory itself is built:** not with the factory. Its repository is worked on the traditional way, with an agent, context files and skills. That avoids the factory repairing itself with itself.

## Why this and not something else

- **Keep the old five Phases and only remove the owner gates**: less change, but Decomposition stays a separate hand-over with nothing to hand over to, and Planning would keep Stages (Option Shaping, Stack Choice) whose only job was to ask the owner.
- **Friction Triage at the start of a Release** instead: the Release's own friction would then wait a whole batch.
- **Repair inside the run** made sense when one project and its factory lived in the same repository. With the factory as a package, fixing it mid-run would change the tool for every project.

## Example

Finish Line: Discovery is a one-hour sitting that ends with the brief and a verified setup (GitHub, a GitHub App, Netlify, Neon, an LLM key). Planning writes the spec and cuts two Release Batches: a walking skeleton (sign in with GitHub, list repositories, deployed) and the rest. Delivery runs the skeleton's Milestones; Release deploys it, and a GitHub App setting the agent missed brings the user back for a ten-minute second sitting. Everything after that runs without the user.

## For visuals

- The five Phases as a loop, Discovery glowing (the user is there), a small ring on Release for the second sitting, the rest in the dark of "unattended".
