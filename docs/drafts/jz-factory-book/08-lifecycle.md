---
chapter: 8
title: Lifecycle, from init to a deployed app
status: agreed
decisions: [D6]
updated: 2026-12-08
---

# 8. Lifecycle, from init to a deployed app

## The problem

The promise is "product decisions only". In the first factory the owner was asked many times across two days: a Batch Size Check, a Stack Choice, 17 assumptions, eight Spec Review Rounds' worth of waiting, and each deploy. Most of those were small. The lifecycle has to gather everything that needs the user into the first sitting, and let the rest run unattended.

## How it works

```mermaid
flowchart LR
    subgraph Sitting["One sitting with the user (about 1 hour)"]
      I["0 Init"] --> S["1 Survey (brownfield only)"] --> V["2 Discovery Interview + completeness loop"] --> B["3 Product Brief, user's yes"] --> O["4 Owner Setup List, verified"]
    end
    subgraph Unattended["Unattended"]
      P["5 Planning"] --> D["6 Decomposition"] --> M["7 Delivery, Milestone by Milestone"] --> R["8 Release"]
      R -->|next Release Batch| P
    end
    O --> P
    M -. "Blocker Decision only" .-> U(("User"))
    M -. "Product Questions, answered later" .-> Q["Inbox in the Web App"]
    R --> Done["Deployed app + demo"]
```

| # | Stage | Who | What happens | Produces |
|---|---|---|---|---|
| 0 | Init | `jzf init`, the user | Checks Node, Git, GitHub CLI, Herdr, and that Claude Code or Codex is installed and logged in. Asks: greenfield or brownfield, ambition (weekend hobby to real business), rigor, the user's technical level, autonomy, a budget cap. Creates the private repo if needed and the Herdr Workspace | `.factory/project.yaml` |
| 1 | Survey | An agent | Brownfield only: reads the existing code and maps it to the golden path, or marks what is foreign | A short codebase survey |
| 2 | Discovery Interview | An agent with the user | About 15 questions, more for larger or stricter projects. Fills a **Spec Readiness checklist**. The agent **researches on the web** as it goes, to check that requirements and assumptions make sense and that the services and concepts fit together. The **completeness loop** runs here: the agent proposes the features the idea needs and "what else must be true" (for example: password reset, rate limits, what happens to a job after a restart), and the user accepts or rejects them in groups | Answers, accepted features |
| 3 | Product Brief | The agent, the user | One page: who it is for, the features, what is out, the first release. **The user's yes** (D6) | `product-brief.md` |
| 4 | Owner Setup List | The agent, the user | Everything only the user can do, derived from the brief and the golden path: accounts, CLI logins, payment methods, domains. Secrets go through `jzf secret set`, never chat or Git. `jzf setup verify` checks each item (for example the CLI's "who am I"). It also tells the user whether to **expect a second sitting** (below) | A verified setup |
| 5 | Planning | Manager and agents | The spec, from the brief and the golden path. Reviews. Cut into Release Batches; the first one is a **walking skeleton** that deploys end to end early | Approved spec, Release Batches |
| 6 | Decomposition | Manager, Team lead | Milestones and Tasks | Milestone Map |
| 7 | Delivery | Team leads, Engineers | Milestone by Milestone, Step by Step (chapters 4 to 6) | Merged Milestones |
| 8 | Release | Release role | Deploys to the target set up in Stage 4, runs the smoke checks | A live version |

**Discovery from a phone (D23).** The first sitting can run in a Claude Code cloud session in the Claude app (Claude only in version 1), so the user can think while walking. There, `jzf` runs **detached**: it appends events to the log and commits and pushes each Interview Round; HQ on the factory's machine pulls from Git every few minutes and catches up. This works because Git is the truth (D3). The Web App sees each Round when it is pushed, not live. The cloud environment needs the factory package installed once, by a setup script: one Owner Setup item.

**The second sitting.** The walking skeleton is the core, most important slice: ugly is fine, but functional and deployed. Deploying it surfaces the problems that would otherwise come late: GitHub settings and rulesets, provider settings an agent misses. Those often need the user. So the user is told, at the end of the first sitting, to expect a short second sitting during the walking skeleton. The agent predicts it from its **Provider Notes** (chapter 9): a provider the factory has used and recorded recently means few surprises; one it has no notes on means a second sitting is likely.

Questions during the unattended part go one of two ways:

- **Product Question:** the agent picks a sensible default, logs it, and goes on. The user answers later in the Web App's inbox; a changed answer becomes new work. Example: "Does a cancelled class refund automatically?" Default: yes, logged.
- **Blocker Decision:** the work cannot go on, or the choice is very hard to undo (an account, a payment, a secret, an irreversible data choice). Only these wait for the user.

## Why this and not something else

- **The Product Brief as the last yes (D6)**, not nothing and not the full spec: it catches a misunderstanding while the user is still there, without technical reading.
- **One sitting** puts the user's attention where it pays most: deciding what the product is. Spreading small questions over days costs more attention than one focused hour.
- **The completeness loop in the interview**, not after the spec: the first factory found most "what else must be true" items late, in Spec Review (30 Required findings in two Rounds). Asking for them before the spec is cheaper.
- **The setup list up front**: in the first factory the user's touches (rulesets, an Environment, deletions) came in small pieces over two days.
- **A walking skeleton first**: the deploy path is the riskiest part, and finding its problems in the first Milestone is cheaper than in the last.
- **Product Questions do not block**: most product choices can be changed later; waiting for the user stalls the whole run.

## Example

A weekend project, a habit tracker. Init takes 3 minutes. The interview asks 9 questions and the completeness loop adds reminders and data export; the user drops export. The brief is one page; yes. The setup list asks for a Vercel and a Neon account; `jzf setup verify` confirms both. The user leaves. Three days later the app is live, with two logged Product Questions in the inbox and no Blocker Decisions.

## For visuals

- Two zones: a small, bright "one sitting" zone and a long "unattended" track; a thin dotted line back to the user for Blocker Decisions only.
- The completeness loop as a ring around the interview, adding feature cards.
