---
chapter: 13
title: Roles
status: agreed
decisions: [D40, D44, D56]
updated: 2026-12-10
---

# 13. Roles

> 🏭 **Factory Floor**: how the factory builds and maintains projects.

## The problem

The first factory has 13 roles. Several existed to put a decision in front of the owner (for example, choosing the stack) or to hand work across a Phase boundary that no longer exists. Each role costs an agent session, a profile to maintain, and briefs between agents, where meaning gets lost. The new Phases ([chapter 11](11-phases.md)) and the golden path remove much of that work.

The test for every role: **does it catch defects, or protect the context of another role, enough to pay for itself?**

## How it works

The factory's roles, organised like a company, are its **Company Protocol**: an Interviewer and an Architect up front, a Manager per Release Batch, a Team lead per Milestone, and Engineers per Task.

```mermaid
flowchart TB
    U(("Owner")) --- I["Interviewer (Discovery)"]
    U -. "Blockers, Needs you" .- M["Manager (one Release Batch)"]
    I -->|"Product Brief"| A["Architect (Planning)"]
    A -->|"Spec + Milestone Map"| M
    M --> T["Team lead (one Milestone)"]
    T --> Im["Implementer"]
    T --> Te["Tester (blind)"]
    T --> Rf["Referee"]
    T --> E["Edge-case Tester"]
    T --> Rv["Reviewer (fresh each Round)"]
    I --> Rv
    A --> Rv
```

| Role | Runs | Owns | Talks to the owner |
|---|---|---|---|
| **Interviewer** | Discovery, once per project; started by `jzf init` | The interview, the completeness loop, web research, the Product Brief, the Owner Setup List | Yes: the first sitting |
| **Architect** | Planning; started when the Product Brief is approved | The spec on the golden path, the Release Batches (walking skeleton first), the Milestone Map | No |
| **Manager** | One Release Batch. The first batch's Manager is started at Brief approval and also examines and approves Planning's spec and map; later batches' Managers are started by `jzf next` (new Work Requests come with Feedback, on the Later list) | Starting Team leads, approving the spec and the map, decisions up to Blockers, the decision log, Friction Triage, turning owner fix requests into fix Milestones (D56) | Blocker Decisions (the second sitting among them) and Needs you |
| **Team lead** | One Milestone | Cutting Tasks, starting Engineers with their context packs, the Milestone's evidence and pull request, its context bank | No |
| **Implementer** | One Task | The contract and the code | No |
| **Tester** | One Task | Tests written from the Task's criteria, without seeing the code | No |
| **Referee** | One Task | Joining code and tests, running them, saying whose side a failure is on | No |
| **Edge-case Tester** | One Milestone | Edge cases, mutation checks, the Proof Walk | No |
| **Reviewer** | One Round; started by the Interviewer, the Architect or a Team lead | An independent review of the Product Brief, the spec, the map or a Milestone | No |

**Two roles talk to the owner, and only two:** the Interviewer in the first sitting, the Manager for Blocker Decisions (the second sitting included) and Needs you. Everyone else is unattended.

### What changes from the first factory

| First factory | New | Why |
|---|---|---|
| Product Analyst | **Interviewer** | Same job, focused on the first sitting |
| Solutions Architect | **Architect** | No Stack Choices left to bring to the owner: the golden path decides |
| Release Engineer | Gone: **the Manager runs the Release** (D44; first a Team lead, as a last, special Milestone, until 10 December 2026: with no Engineers to lead, the Release's agent Steps went to the Manager) | On the golden path the deploy is scripted (Vercel); one fewer role and profile |
| Polisher | Gone, and no tidy pass in its place (D40) | Tidying catches few defects; the Reviewer still checks the result |
| Scout | Gone (D40) | Agents read the code themselves; a pane per question was more than version 1 needs |
| Engineer (the shared base) | Kept as a concept: what every Engineer has in common | |
| All others | Kept | Each catches defects or protects another role's context |

13 roles become 9.

**Engines are set per role** ([chapter 4](04-running-agents.md), D40): for example a high effort for the Interviewer, Architect and Reviewer. The defaults live in the engines file, not here.

## Why this and not something else

- **Ten roles, the Scout among them, and an Implementer's tidy pass** (8 December 2026, cut on 9 December 2026 in design review 3, D40).
- **Keep all 13**: no change risk, but two roles whose main job is gone, and two more agents per run to brief.
- **Merge the Tester, Referee and Edge-case Tester into one**: cheaper, but the blind Tester's value is that it never sees the code, and the Referee's is that it protects the Team lead's context.
- **No Architect, the Manager plans**: the Manager would fill its context with the spec it then has to judge.

## Example

Finish Line's run: one Interviewer (the sitting), one Architect (the spec, two Release Batches), one Manager per batch, a Team lead per Milestone with its Engineers per Task, a fresh Reviewer per Round; the Manager runs each Release itself (D44). The owner hears only from the Interviewer, and once from the Manager, about a GitHub App setting.

## For visuals

- An org chart that lights up as roles become active; the two that talk to the owner wear a speech-bubble badge.
