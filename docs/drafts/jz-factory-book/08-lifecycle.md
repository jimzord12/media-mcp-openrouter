---
chapter: 8
title: Lifecycle, from init to a deployed app
status: agreed
decisions: [D3, D6, D27, D30, D35, D40, D51]
updated: 2026-12-10
---

# 8. Lifecycle, from init to a deployed app

> 🏭 **Factory Floor**: how the factory builds and maintains projects.

## The problem

The promise is "product decisions only". In the first factory the owner was asked many times across two days: a Batch Size Check, a Stack Choice, 17 assumptions, eight Spec Review Rounds' worth of waiting, and each deploy. Most of those were small. The lifecycle has to gather everything that needs the owner into the first sitting, and let the rest run unattended.

## How it works

```mermaid
flowchart LR
    subgraph Sitting["The first sitting, with the owner"]
      I["Init"] --> V["Interview + completeness loop"] --> B["Product Brief, owner's yes"] --> O["Owner Setup List, verified"]
    end
    subgraph Unattended["Unattended"]
      P["Planning (spec, Release Batches, Milestone Map)"] --> M["Delivery, Milestone by Milestone"] --> R["Release"]
      R -->|next Release Batch| M
    end
    B -->|"starts Planning at once"| P
    O -->|"needed before Delivery"| M
    M -. "Blocker Decision only" .-> U(("Owner"))
    M -. "Product Questions, answered later" .-> Q["Needs you, in the Web App"]
    R --> Done["Deployed app + demo"]
```

**The six Init Questions** (version 1; greenfield is the only answer, so it is not asked). All six are asked: knowing the person is what lets agents decide as that person would. In version 1, two answers are context only, not switches (D42):

| Question | Values | Effect in version 1 |
|---|---|---|
| Name | A short name | The repository's name and the containers' prefix |
| Ambition | hobby, side project, business | The interview's depth: about 8, 15 or 25 questions |
| Rigor | light, standard, strict | The Review Round limit: 1, 2 or 3 |
| Technical level | none, some, developer | How the Interviewer words its questions, and whether it shows technical choices |
| Autonomy | Autopilot, Ask first | Recorded as the owner's preference and given to every agent as context. Version 1 always runs in Autopilot; Ask first's waiting Product Questions and Deploy Approval are on the Later list (D42) |
| Budget cap | US dollars per Release Batch | Recorded as the owner's preference and shown beside the recorded cost (chapter 6). In version 1 no guard enforces it; the guard is on the Later list (D42) |

```yaml
# .factory/project.yaml (sketch)
name: finish-line
ambition: side-project
rigor: standard
technical_level: none
autonomy: autopilot
budget_cap_usd: 150
```

The Phases are those of chapter 11; their Stages and Steps are in chapters 15 and 16.

| Phase and part | Who | What happens | Produces |
|---|---|---|---|
| Discovery: Init | `jzf init`, the owner | Checks Node, pnpm, Git, GitHub CLI, Docker, the pinned worker image, that HQ is running and that HQ can reach Doppler (from slice 3; Codex after version 1). Asks the six Init Questions above. Creates the private repository from the project template, then asks HQ for the control container (`<project>-control`), which uses the control login slot the owner logged in at Pi setup (gate G4; D51). Refuses while another project is active | `.factory/project.yaml` |
| Discovery: Survey | An agent | After version 1, brownfield only: reads the existing code and maps it to the golden path | A short codebase survey |
| Discovery: Interview | The Interviewer, with the owner | About 15 questions, more for larger ambitions. Fills a **Spec Readiness checklist**. The agent **researches on the web** as it goes, to check that requirements and assumptions make sense and that the services and concepts fit together. The **completeness loop** runs here: the agent proposes the features the idea needs and "what else must be true" (for example: account deletion, rate limits, what happens to a job after a restart), and the owner accepts or rejects them in groups. **The golden path bounds the loop (review R5-09):** the Interviewer's pack lists the provider slots (a kind of service, such as host or database) the golden path supports (chapter 10); a feature that needs one it lacks (email, payments, file storage) goes to the brief's Out section as "needs provider slot X", where the owner sees it at Brief Approval, and if the core idea itself needs one, the Interviewer says so before the setup list | Answers, accepted features |
| Discovery: Product Brief | The Interviewer, the owner | One page: who it is for, the features, what is out, the first release. **The owner's yes** (D6) | `product-brief.md` |
| Discovery: Owner Setup List | The Interviewer, the owner | Everything only the owner can do, derived from the brief and the golden path: accounts, and the tokens the factory keeps in Doppler (the repository's fine-grained GitHub token, D39), payment methods, domains, the product's Vercel project. Product secrets go straight into that Vercel project, from Vercel's dashboard on the phone or with `jzf secret set` on the Pi's host over SSH (HQ sends it through its own Vercel token, never in a container), never chat or Git (D35, D40). `jzf setup verify` checks each item through HQ (an account answers, a secret exists by name in Vercel). It also tells the owner whether to **expect a second sitting** (below) | A verified setup |
| Planning | Architect, Reviewers, Manager | The spec, from the brief and the golden path, reviewed. Cut into Release Batches; the first one is a **walking skeleton** that deploys end to end early. The Milestone Map | Approved spec, Release Batches, Milestone Map |
| Delivery | Team leads, Engineers | Milestone by Milestone, Step by Step | Merged Milestones |
| Release | The Manager, with HQ and CI (D44) | Deploys to the target set up in Discovery, runs the smoke checks | A live version |
| Demo | The owner | Comments after the demo are kept as notes the owner reads; version 1 has no Feedback Phase (cut in review Round 3) | Notes |

**The first sitting runs on the Pi, over SSH.** The owner, on a laptop or on the phone's terminal app, runs `jzf init` and is then attached to the control container's Herdr (`docker exec … herdr`), where the Interviewer runs the interview and the owner approves the brief. HQ starts no agent on its own initiative: it executes what `jzf` asks (D27). Holding the sitting in a Claude Code cloud session from the phone (D23) moved to Later on 9 December 2026 (review R3-04): it needed a second, detached mode of `jzf` and a hand-over to the Pi; the two version 1 apps already exist as ideas, so their sittings are short.

**Planning does not wait for the setup.** The Architect starts when the brief is approved, while the owner works through the Owner Setup List; Delivery starts only once `jzf setup verify` passes.

**The second sitting.** The walking skeleton is the core, most important slice: ugly is fine, but functional and deployed. Deploying it surfaces the problems that would otherwise come late: GitHub settings and rulesets, provider settings an agent misses. Those often need the owner. So the owner is told, at the end of the first sitting, to expect a short second sitting during the walking skeleton. The agent predicts it from its **Provider Notes** (chapters 10 and 14): a provider the factory has used and recorded recently means few surprises; one it has no notes on means a second sitting is likely.

Questions during the unattended part go one of two ways:

- **Product Question:** in Autopilot, the agent picks a sensible default, logs it, and goes on (in Ask first mode it waits). The owner answers later in the Web App's Needs you; a changed answer is kept as a note the owner reads (version 1 has no Feedback Phase; whether an owner request can reach a running batch is open, chapter 7, review R5-02). Example: "Does a cancelled class refund automatically?" Default: yes, logged.
- **Blocker Decision:** the work cannot go on, or the choice is very hard to undo (an account, a payment, a secret, an irreversible data choice). Only these wait for the owner.

## Why this and not something else

- **The Product Brief as the last yes (D6)**, not nothing and not the full spec: it catches a misunderstanding while the owner is still there, without technical reading.
- **One first sitting** puts the owner's attention where it pays most: deciding what the product is. Spreading small questions over days costs more attention than one focused session.
- **The completeness loop in the interview**, not after the spec: the first factory found most "what else must be true" items late, in Spec Review (30 Required findings in two Rounds). Asking for them before the spec is cheaper.
- **The setup list up front**: in the first factory the owner's touches (rulesets, an Environment, deletions) came in small pieces over two days.
- **A walking skeleton first**: the deploy path is the riskiest part, and finding its problems in the first Release Batch is cheaper than in the last.
- **Product Questions do not block** (in Autopilot): most product choices can be changed later; waiting for the owner stalls the whole run.

## Example

A weekend project, a habit tracker. Init takes 3 minutes. The interview asks 9 questions and the completeness loop adds account deletion and data export; the owner drops export. The brief is one page; yes. The setup list asks for a Vercel account, Neon through Vercel and a GitHub OAuth client; `jzf setup verify` confirms each. The owner leaves. Three days later the app is live, with two logged Product Questions in the inbox and no Blocker Decisions.

## For visuals

- Two zones: a bright "first sitting" zone and a long "unattended" track; a thin dotted line back to the owner for Blocker Decisions only.
- The completeness loop as a ring around the interview, adding feature cards.
