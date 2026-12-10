---
chapter: 8
title: Lifecycle, from init to a deployed app
status: agreed
decisions: [D6, D27, D35, D39, D42, D44, D51, D56]
updated: 2026-12-10
---

# 8. Lifecycle, from init to a deployed app

> 🏭 **Factory Floor**: how the factory builds and maintains projects.

## The problem

The promise is "product decisions only". In the first factory the owner was asked many times across two days: for example 17 assumptions to confirm, eight Spec Review Rounds' worth of waiting, and each deploy. Most of those were small. The lifecycle has to gather everything that needs the owner into the first sitting, and let the rest run unattended.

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
| Budget cap | US dollars per Release Batch | Recorded as the owner's preference and shown beside the recorded cost ([chapter 6](06-reporting-and-enforcement.md)). In version 1 no guard enforces it; the guard is on the Later list (D42) |

```yaml
# .factory/project.yaml (sketch)
name: finish-line
ambition: side-project
rigor: standard
technical_level: none
autonomy: autopilot
budget_cap_usd: 150
```

The Phases are those of [chapter 11](11-phases.md); their Stages and Steps are in chapters 15 and 16.

| Phase and part | Who | What happens | Produces |
|---|---|---|---|
| Discovery: Init | `jzf init`, the owner | Checks Node, pnpm, Git, GitHub CLI, Docker, the pinned worker image, that HQ is running and that HQ can reach Doppler (from slice 3; Codex after version 1). Asks the six Init Questions above. Creates the repository and its Git path, then asks HQ for the control container (`<project>-control`), which uses the control login slot the owner logged in at Pi setup (spike S1; D51). Refuses while another project is active. The order is in [what `jzf init` does](#what-jzf-init-does-in-order), below | `.factory/project.yaml` |
| Discovery: Survey | An agent | After version 1, brownfield only: reads the existing code and maps it to the golden path | A short codebase survey |
| Discovery: Interview | The Interviewer, with the owner | About 15 questions, more for larger ambitions, with web research and the completeness loop, bounded by the golden path ([the interview](#the-interview), below) | Answers, accepted features |
| Discovery: Product Brief | The Interviewer, the owner | One page: who it is for, the features, what is out, the first release. **The owner's yes** (D6), given to HQ ([Brief Approval](#brief-approval), below) | `product-brief.md` |
| Discovery: Owner Setup List | The Interviewer, the owner | Everything only the owner can do, verified by `jzf setup verify`; it also says whether to expect a second sitting ([the setup list](#the-setup-list), below) | A verified setup |
| Planning | Architect, Reviewers, Manager | The spec, from the brief and the golden path, reviewed. Cut into Release Batches; the first one is a **walking skeleton** that deploys end to end early. The Milestone Map | Approved spec, Release Batches, Milestone Map |
| Delivery | Team leads, Engineers | Milestone by Milestone, Step by Step | Merged Milestones |
| Release | The Manager, with HQ and CI (D44) | Deploys to the target set up in Discovery, runs the smoke checks | A live version |
| Demo | The owner | Comments are kept as notes; **Something's wrong** sends an owner fix request that the Manager turns into a fix Milestone (D56). After the walking skeleton only, the next batch waits up to 24 hours for Looks good or Something's wrong | Notes, fix requests |

### What `jzf init` does, in order

The interview's first commit needs the whole Git path, so `jzf init` builds it before any agent runs. It runs on the Pi's host, as the owner:

1. **Environment Check** and the six Init Questions.
2. **The repository.** `jzf init` creates the private repository with `gh`, pushes the project template to `main`, and creates the branch `plan` from it.
3. **HQ's token for it.** `jzf init` stops and asks the owner to make the repository's fine-grained token (D39) and put it in Doppler, with the exact name and permissions to use. It waits until HQ can read the token and reach the repository with it.
4. **The mirror.** HQ has the Git keeper clone the repository into the project's mirror.
5. **The `main` guard's baseline.** HQ records the commit `main` points to, so the guard (D53, [chapter 6](06-reporting-and-enforcement.md)) knows where `main` should be.
6. **The control container.** Only then does `jzf init` ask HQ for `<project>-control`. HQ creates it, its start script clones from the mirror, and HQ starts the Interviewer on `plan`.

The token is part of Init, not of the Owner Setup List: without it, no Interview Round could be pushed.

### Brief Approval

- The owner's yes is an owner action that reaches HQ directly, not an agent's claim: `jzf brief approve` on the host (over SSH, in the sitting), or **Approve brief** in Needs you.
- HQ records it as an owner touch and a work record, then starts the Architect and the first Manager as one transition.
- The first Manager works on `plan` in its own Tab, `manager-1`, until Slicing names the batch; from Plan Merge on, its Tab is the batch's name and it commits on `batch/<name>`.

### The interview

- The Interviewer asks about 15 questions, more for larger ambitions, and fills a **Spec Readiness checklist**.
- It **researches on the web** as it goes, to check that requirements and assumptions make sense and that the services and concepts fit together.
- The **completeness loop** runs here: the agent proposes the features the idea needs and "what else must be true" (for example: account deletion, rate limits, what happens to a job after a restart), and the owner accepts or rejects them in groups.
- **The golden path bounds the loop.** The Interviewer's pack lists the provider slots (a kind of service, such as host or database) the golden path supports ([chapter 10](10-golden-path.md)).
  - A feature that needs a slot the golden path lacks (email, payments, file storage) goes to the brief's Out section as "needs provider slot X", where the owner sees it at Brief Approval.
  - If the core idea itself needs one, the Interviewer says so before the setup list.

### The setup list

- It lists everything only the owner can do, derived from the brief and the golden path: accounts, payment methods, domains, the product's Vercel project, and any further tokens the factory keeps in Doppler. The repository's own GitHub token is already in place from Init (above).
- Product secrets go straight into the product's Vercel project, never chat or Git: from Vercel's dashboard on the phone, or with `jzf secret set` on the Pi's host over SSH (HQ sends it through its own Vercel token, never through a container) (D35).
- `jzf setup verify` checks each item through HQ: an account answers, a secret exists by name in Vercel.
- Setup Verify is HQ's machine Step, not an agent's. The owner starts it when done, from the phone (**Done, verify** in Needs you) or with `jzf setup verify` on the host. A pass records `setup.verified`, the event the Manager waits for before `jzf start milestone`; a miss lists the items still open in Needs you.
- The Interviewer's work ends with the Setup List Step, so it does not stand for days while the owner works through the list.
- It tells the owner whether to **expect a second sitting** (below).

### Sittings and questions

**The first sitting runs on the Pi, over SSH.** The owner, on a laptop or on the phone's terminal app, runs `jzf init` and is then attached to the control container's Herdr (`docker exec … herdr`), where the Interviewer runs the interview and the owner approves the brief. HQ starts no agent on its own initiative: it executes what `jzf` asks (D27). Holding the sitting in a Claude Code cloud session from the phone is on the Later list ([chapter 9](09-version-1-scope.md)): it needs a second, detached mode of `jzf` and a hand-over to the Pi, and the two version 1 apps already exist as ideas, so their sittings are short.

**Planning does not wait for the setup.** The Architect starts when the brief is approved, while the owner works through the Owner Setup List; Delivery starts only once `jzf setup verify` passes.

**The second sitting.** The walking skeleton is the core, most important slice: ugly is fine, but functional and deployed. Deploying it surfaces the problems that would otherwise come late: GitHub settings and rulesets, provider settings an agent misses. Those often need the owner. So the owner is told, at the end of the first sitting, to expect a short second sitting during the walking skeleton. The agent predicts it from its **Provider Notes** (chapters 10 and 14): a provider the factory has used and recorded recently means few surprises; one it has no notes on means a second sitting is likely.

Questions during the unattended part go one of two ways:

- **Product Question:** in Autopilot, the agent picks a sensible default, logs it, and goes on (in Ask first mode it waits). The owner answers later in the Web App's Needs you; a changed answer is kept as a note the owner reads (version 1 has no Feedback Phase; to make it change the build, the owner sends it as a fix request, D56). Example: "Does a cancelled class refund automatically?" Default: yes, logged.
- **Blocker Decision:** the work cannot go on, or the choice is very hard to undo (an account, a payment, a secret, an irreversible data choice). Only these wait for the owner.

**Still to prove** on the real machine, in [chapter 21](21-spikes.md): S1 (the login slots).

## Why this and not something else

- **The Product Brief as the last yes (D6)**, not nothing and not the full spec: it catches a misunderstanding while the owner is still there, without technical reading.
- **One first sitting** puts the owner's attention where it pays most: deciding what the product is. Spreading small questions over days costs more attention than one focused session.
- **The completeness loop in the interview**, not after the spec: the first factory found most "what else must be true" items late, in Spec Review (30 Required findings in two Rounds). Asking for them before the spec is cheaper.
- **The setup list up front**: in the first factory the owner's touches (rulesets, an Environment, deletions) came in small pieces over two days.
- **A walking skeleton first**: the deploy path is the riskiest part, and finding its problems in the first Release Batch is cheaper than in the last.
- **Product Questions do not block** (in Autopilot): most product choices can be changed later; waiting for the owner stalls the whole run.

## Example

A weekend project, a habit tracker. Init takes 3 minutes. The interview asks 9 questions and the completeness loop adds account deletion and data export; the owner drops export. The brief is one page; yes. The setup list asks for a Vercel account, Neon through Vercel and a GitHub OAuth client; `jzf setup verify` confirms each. The owner leaves. Three days later the app is live, with two logged Product Questions in Needs you and no Blocker Decisions.

## For visuals

- Two zones: a bright "first sitting" zone and a long "unattended" track; a thin dotted line back to the owner for Blocker Decisions only.
- The completeness loop as a ring around the interview, adding feature cards.
