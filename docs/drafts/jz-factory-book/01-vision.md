---
chapter: 1
title: Vision
status: agreed
decisions: []
updated: 2026-12-09
---

# 1. Vision

> 🏭 **Factory Floor**: how the factory builds and maintains projects.

## The problem

Building a real application with AI coding agents today still needs a senior developer's attention, for weeks. The agents write code fast, but a person has to choose the stack, plan the work, check every result, catch what was forgotten, and keep the whole thing on track. Attention, not tokens, is the scarce resource.

## How it works

The JZ Software Factory is a product that builds complex applications and platforms in the JS/TS ecosystem with as little of its user's attention as possible.

- It works from **predefined options** that follow well-known best practices, standards, conventions and patterns. It does not invent a new way each time.
- The user makes **product decisions only**: what the product does and for whom. Technical decisions are the factory's, unless the user configures it otherwise.
- It **spends more tokens to save attention**: extra reviews, independent tests, completeness checks, retries.

The user's journey:

```mermaid
flowchart LR
    A["Idea (existing repo after version 1)"] --> B["Install the package"]
    B --> C["jzf init: checks the machine, asks six Init Questions"]
    C --> D["Interview with an agent (about 15 questions)"]
    D --> E["Owner Setup List: accounts, CLIs, logins, done in one sitting"]
    E --> F["The factory builds, end to end"]
    F --> G["A deployed app"]
    F -. "only a Blocker Decision" .-> U["The user"]
```

1. The user has an idea (greenfield) or an existing project (brownfield), and installs the package, globally or in the repo.
2. `init` checks that Claude Code (Codex after version 1) is installed, asks six Init Questions (for example rigor, the user's technical level, the budget; chapter 8 lists all six), and starts an interactive agent session.
3. The agent loads the factory's context and interviews the user until it understands the project. About 15 questions; more for a larger ambition.
4. It lists, up front, everything only the user can do: create an account on a service, install and log in to a CLI, add a payment method.
5. Then it works through to the end. It stops only for a Blocker Decision.

## Why this and not something else

- **More tokens, less attention** is the core trade. A user who would rather spend money than hours is the buyer.
- **Predefined options over free choice.** Every option the factory supports lowers the chance of one-shotting a project. A narrow, proven path is the main lever.
- **Product decisions only.** Technical decisions are where a non-expert user is weakest and where agents need the most guidance; fixing them in advance removes most questions.

## Example

*(After version 1: payments are not on version 1's golden path.)* A founder says: "I want a booking platform for small yoga studios." The interview finds the users, the core flows, payments and the scale. The Owner Setup List asks for a Stripe account, a hosting account and a domain. Then the factory builds, tests and deploys it. The founder is asked one more thing in the whole run, a Blocker Decision: connecting the studio's payment account, which only they can do. A product choice (does a cancelled class refund automatically?) was answered by default and waits in the inbox, should they want to change it.

## Who it is for, and the target

The user is a **product owner or stakeholder, not a developer**. They communicate the idea and what they want built; the factory does the developer's work, including finding problems and taking the technical decisions.

The aim is **real projects that can earn income**, not toy projects. The owner's targets (8 December 2026):

| Compared with | Target |
|---|---|
| The owner working alone | 10 to 20 times faster |
| The owner with Claude Code and skills, at the monitor | 3 to 5 times faster, ideally close to 5 |

The gain comes from attention: with Claude Code alone the owner sits at the monitor, waits, finds problems, surfaces them and decides. In the factory the owner does none of that.

## The pitch

> If you prefer to spend 5-10x more tokens to get the same (or very close) result as an average senior dev using AI with medium-high attention, this is for you.

The goal: one-shot an app that would take a senior developer 2 to 4 weeks.

Self-improvement, monitoring, metrics and analytics start simple and grow later.

## Where it goes

The owner's picture of how the factory evolves (8 December 2026):

- It **starts coupled and a little rigid**: one golden path, one flow, full ceremony.
- As it is used and measured, it **breaks apart**: its modules become isolated and less coupled, so a project can take only what it needs.
- A **lighter mode** for small projects, with less ceremony, fewer roles and less reviewing. A factory that works on complex projects will work on small ones; the real test is making it light without losing quality.
- In the end, **the initialization agent configures the factory** for each project.

None of this is in version 1 (chapter 9).

## For visuals

- A balance scale: tokens on one side, the user's attention on the other.
- The journey as a horizontal timeline, with the user's touch points highlighted (init, interview, setup list, rare blocker).
