# What we know: jz-factory and jz-way

Written 13 December 2026, from this repository's archive (`../archive/2026-12/`).

Every claim links to the archived file it comes from. Where two sources disagree, the later one wins, and this page says so when it matters. Decisions the owner took on 13 December 2026 after the archive's newest file was written have no archive source: they are marked **(owner, 13 Dec, after the archive)**.

## The story in five lines

1. **Factory V0** was a prose-only spike inside the Media MCP repository: Phases, roles and templates that agents read, with no code ([V0 README](../archive/2026-12/04-factory-v0/README.md), [direction record, decision 1](../archive/2026-12/01-direction/factory-direction-2026-12-13.md)).
2. Running it on real work from 3 to 11 December 2026 produced 52 Friction Reports and three Pit Stops of repairs ([friction inbox](../archive/2026-12/05-friction-inbox/README.md), [Pit Stop log](../archive/2026-12/05-friction-inbox/pit-stop-log.md)).
3. **The book** designed a version 1 with its own Factory HQ, containers on a Raspberry Pi and decisions D1 to D64; none of it was built ([book README](../archive/2026-12/03-book/README.md), [decisions](../archive/2026-12/03-book/decisions.md)).
4. On 13 December 2026 a modular "core plus packages" design was started, then paused when research showed Mastra's workflows can be the flow engine ([core design status](../archive/2026-12/01-direction/factory-core-design-2026-12-13.md), [Mastra direction](../archive/2026-12/01-direction/factory-mastra-direction-2026-12-13.md)).
5. The same day the effort split into two projects, the factory and the way of working, each with its own repository, steered from this hub ([Mastra direction, decision 1](../archive/2026-12/01-direction/factory-mastra-direction-2026-12-13.md#decided-by-the-owner); the repositories: owner, 13 Dec, after the archive).

## The three repositories

| Repository | Holds |
|---|---|
| `jz-hub` (this one) | The charter, the plan across both projects, and the history (this archive) |
| `jz-factory` | The engine: runs coding agents unattended on a Raspberry Pi 5, 24/7, on the owner's own subscriptions, with Mastra workflows plus a slim HQ |
| `jz-way` | The owner's way of working: playbooks, workflows (sequences of playbooks per kind of work), golden paths (stack and opinions), conventions |

**The one-way rule:** jz-way may read jz-factory's contract; jz-factory never knows jz-way. **(owner, 13 Dec, after the archive)**

## The decisions so far

All taken by the owner. Source in the last column.

| # | Decision | Source |
|---|---|---|
| 1 | The spike factory in `jz-software-factory/` is called **Factory V0 (the Spike factory)**; "first factory" is an alias | [direction record, 1](../archive/2026-12/01-direction/factory-direction-2026-12-13.md#decided-by-the-owner) |
| 2 | The owner's way of working is named **The JZ Way**; it holds Phases, playbooks, skills, briefs and the golden path. It is now the `jz-way` repository | [direction record, 3](../archive/2026-12/01-direction/factory-direction-2026-12-13.md#decided-by-the-owner); repository: (owner, 13 Dec, after the archive) |
| 3 | **Agent Exams** is not part of The JZ Way; it is a loosely coupled department with ports and adapters, in its own private repository when Round 1 is built | [direction record, 4](../archive/2026-12/01-direction/factory-direction-2026-12-13.md#decided-by-the-owner), [Agent Exams README](../archive/2026-12/06-agent-exams/README.md) |
| 4 | **Two parts:** a way of working (playbooks plus a golden path) and a factory (a server that runs them unattended, started by events) | [Mastra direction, 1](../archive/2026-12/01-direction/factory-mastra-direction-2026-12-13.md#decided-by-the-owner) |
| 5 | **Mastra's workflows are the engine;** HQ becomes a slim Mastra app with the owner's own agent step, containers, Git keeper, event intake, usage windows and safety rules | [Mastra direction, 2](../archive/2026-12/01-direction/factory-mastra-direction-2026-12-13.md#decided-by-the-owner) |
| 6 | **Subscriptions only.** Agents are the unmodified `claude -p` and `codex exec`, in a container, on the owner's login. Never Mastra agents or Claude model-provider packages | [Mastra direction, 3](../archive/2026-12/01-direction/factory-mastra-direction-2026-12-13.md#decided-by-the-owner) |
| 7 | **The engine drives the flow, with a fresh agent per Step.** This replaces the book's D2 and settles D41 | [Mastra direction, 4](../archive/2026-12/01-direction/factory-mastra-direction-2026-12-13.md#decided-by-the-owner) |
| 8 | **Containers are stateless:** an agent reads its context from the repository and writes results back in Git | [Mastra direction, 5](../archive/2026-12/01-direction/factory-mastra-direction-2026-12-13.md#decided-by-the-owner) |
| 9 | **Product repositories are private, with GitHub Pro,** which protects `main` (replacing D53) and allows Codex | [Mastra direction, 6](../archive/2026-12/01-direction/factory-mastra-direction-2026-12-13.md#decided-by-the-owner); confirmed (owner, 13 Dec, after the archive) |
| 10 | **Every ship bumps the version and writes the changelog,** through a popular release tool chosen with the golden path | [Mastra direction, 7](../archive/2026-12/01-direction/factory-mastra-direction-2026-12-13.md#decided-by-the-owner) |
| 11 | **Three private repositories,** `jz-hub`, `jz-factory`, `jz-way`, with the one-way rule; `jz-hub` is the control hub | (owner, 13 Dec, after the archive) |
| 12 | **Workflows live in each product repository under `.jz-factory/`,** with the agents' context layers. Agents may read that folder but never change it: the Git keeper refuses such commits, and the factory reads workflows from the protected `main` | (owner, 13 Dec, after the archive) |
| 13 | **Each product picks its own workflow set.** Workflow sets are content; the factory offers an SDK of building blocks; the format is open | (owner, 13 Dec, after the archive) |
| 14 | **The agent-run building block takes four inputs:** a playbook, named context layers, input files, a result contract | (owner, 13 Dec, after the archive) |
| 15 | **Triggers are generic:** file-pattern, issue, webhook and schedule. The factory knows no work-tracking convention | (owner, 13 Dec, after the archive) |
| 16 | **Planning uses Matt Pocock's Wayfinder on GitHub Issues:** a charter map in `jz-hub`, one map per project in its repository | (owner, 13 Dec, after the archive); the idea first appears in the [direction record](../archive/2026-12/01-direction/factory-direction-2026-12-13.md#for-the-roadmap-session) |
| 17 | **The spike waits** until the charter is charted | (owner, 13 Dec, after the archive) |

Two later decisions overrule earlier text, and it matters:

- **Where workflows live.** The Mastra direction put playbooks on the Pi in the factory's own `playbooks/` folder, with a `.factory.yaml` in each product ([the picture](../archive/2026-12/01-direction/factory-mastra-direction-2026-12-13.md#the-picture)). Decision 12 moves them into each product's `.jz-factory/`.
- **The `.work/` convention.** The Mastra direction agreed the idea of a `.work/` folder replacing Backlog.md, which the factory would watch ([decision 8](../archive/2026-12/01-direction/factory-mastra-direction-2026-12-13.md#decided-by-the-owner)). Decision 15 says the factory knows no work-tracking convention. Whether `jz-way` keeps `.work/` as a convention of its own is open.

## The two projects in brief

**jz-factory.** One Node service on the Pi, built on Mastra ([the picture](../archive/2026-12/01-direction/factory-mastra-direction-2026-12-13.md#the-picture)). Mastra runs the flows: `.then`, `.branch`, `.dountil`, `.foreach`, `suspend` and `resume` ([workflow engines research](../archive/2026-12/02-research/workflow-engines-research-2026-12-13.md#1-mastra)). The factory's own code does what Mastra lacks: the agent step, the containers, the Git keeper (the only thing that pushes and holds the GitHub token), webhook intake, waiting out usage windows, and the safety rules ([what Mastra replaces](../archive/2026-12/01-direction/factory-mastra-direction-2026-12-13.md#what-mastra-replaces-in-the-book)). In short, Mastra takes the flow-engine half of the book's HQ, and the factory keeps the safety half. Detail: `jz-factory: docs/digest.md`.

**jz-way.** Playbooks built mostly from popular skill collections, plus the golden path: the owner's opinions those skills lack, such as the stack, GitHub flow, a protected and always-deployable `main`, feature flags and versioning ([Mastra direction, 1](../archive/2026-12/01-direction/factory-mastra-direction-2026-12-13.md#decided-by-the-owner)). The recommended base is Addy Osmani's agent-skills, with Matt Pocock's skills for interviewing, tickets and review, and Superpowers for debugging; single skills are copied and pinned, never whole plugins ([ways of working research](../archive/2026-12/02-research/ways-of-working-research-2026-12-13.md#recommendation)). That is recommended, not decided ([Mastra direction](../archive/2026-12/01-direction/factory-mastra-direction-2026-12-13.md#recommended-not-yet-decided)). Detail: `jz-way: docs/digest.md`.

## What carries over, and what is superseded

| From | Item | Status | Source |
|---|---|---|---|
| Book | The problem it solves, its safety design, its golden path | **Stands** | [Mastra direction](../archive/2026-12/01-direction/factory-mastra-direction-2026-12-13.md#what-this-replaces) |
| Book | Only the Git keeper pushes; no secret reaches an agent; agents cannot change CI (D32, D35, D47, D48, D53) | **Kept as designed;** GitHub Pro now also protects `main` | [mapper](../archive/2026-12/01-direction/factory-mastra-direction-2026-12-13.md#what-mastra-replaces-in-the-book), [decisions](../archive/2026-12/03-book/decisions.md) |
| Book | Login slots (D49, D51, D54) and agent containers (D27, D44) | **Kept;** containers become `docker run` per step or per item | [mapper](../archive/2026-12/01-direction/factory-mastra-direction-2026-12-13.md#what-mastra-replaces-in-the-book) |
| Book | Golden path: Next.js as BFF plus a Hono service, one package, a fork of blur-stack, Vercel and Neon (D13, D26, D60) | **Stands** as the starting golden path | [chapter 10](../archive/2026-12/03-book/10-golden-path.md), [repo study](../archive/2026-12/07-other/golden-path-repo-study-2026-12-10.md) |
| Book | The Golden Example, ibuiltthis, as the repeatable benchmark (D57, D61) | Not revisited | [decisions](../archive/2026-12/03-book/decisions.md) |
| Book | The Playbook graph, Step outcomes, loop limits, per-Milestone repeats (D58) | **Superseded** by Mastra workflows | [mapper](../archive/2026-12/01-direction/factory-mastra-direction-2026-12-13.md#what-mastra-replaces-in-the-book) |
| Book | "Agents decide, HQ executes" (D2), standing Manager and Team leads (D41), `hq wait --for` (D37) | **Superseded:** the engine drives, a fresh agent per Step | [Mastra direction, 4](../archive/2026-12/01-direction/factory-mastra-direction-2026-12-13.md#decided-by-the-owner) |
| Book | Herdr as the harness (D1, D4) | **Superseded:** the agent step runs `claude -p` directly | [mapper](../archive/2026-12/01-direction/factory-mastra-direction-2026-12-13.md#what-mastra-replaces-in-the-book) |
| Book | Runtime events in SQLite (D30), the mailbox and `hq` CLI (D31, D63) | **Superseded** by Mastra's run storage and a thin CLI over its API | [mapper](../archive/2026-12/01-direction/factory-mastra-direction-2026-12-13.md#what-mastra-replaces-in-the-book) |
| Book | "HQ alone guards `main`" (D53) | **Superseded** by GitHub Pro | [Mastra direction, 6](../archive/2026-12/01-direction/factory-mastra-direction-2026-12-13.md#decided-by-the-owner) |
| Book | Pins per batch, upgrades at Milestone boundaries (D52); waking after usage limits (D17); pause and resume (D50) | **Kept in spirit,** rebuilt as glue on Mastra | [mapper](../archive/2026-12/01-direction/factory-mastra-direction-2026-12-13.md#what-mastra-replaces-in-the-book) |
| Core design | Its own flow engine: Steps, groups, loops, loader | **Paused;** Mastra does most of it | [core design status](../archive/2026-12/01-direction/factory-core-design-2026-12-13.md) |
| Core design | Capabilities and container kinds, the owner's controls, the engine interface | **May feed** the slim HQ | [core design status](../archive/2026-12/01-direction/factory-core-design-2026-12-13.md) |
| Vision note | "The ability is the extension; the specific thing is content" | **Echoed** in decision 13 (workflow sets are content, the factory offers building blocks) | [direction record](../archive/2026-12/01-direction/factory-direction-2026-12-13.md#the-owners-lean-to-settle-in-the-core-design) |
| Vision note | A package system after pi: install, remove, lockfile, matrix experiments | **Later;** not planned now | [vision note](../archive/2026-12/01-direction/factory-modularity-vision-2026-12-13.md#the-milestones) |
| Direction record | Order of work: core design, then book, then "the factory in 10 minutes", then the roadmap | **Superseded** by the Mastra direction's next steps, then by decision 17 | [Mastra direction](../archive/2026-12/01-direction/factory-mastra-direction-2026-12-13.md#what-this-replaces) |
| V0 | Prose roles and Phases agents read and follow by instruction | **Superseded** by a code engine; the lessons carry over | [V0 README](../archive/2026-12/04-factory-v0/README.md) |
| V0 | The words Step, Handover and Done when | Used by the later designs | [V0 glossary](../archive/2026-12/04-factory-v0/GLOSSARY.md), [vision note glossary](../archive/2026-12/01-direction/factory-modularity-vision-2026-12-13.md#glossary) |
| V0 | Factory Evaluation: every Task kept as a replayable case | Cut from version 1 (D40); a candidate input for matrix experiments later | [factory-evaluation](../archive/2026-12/04-factory-v0/factory-evaluation.md), [vision note](../archive/2026-12/01-direction/factory-modularity-vision-2026-12-13.md#what-already-points-this-way) |
| Media MCP | Backlog.md for work items | **Superseded** for product work (decisions 15 and 16) | [Mastra direction, 8](../archive/2026-12/01-direction/factory-mastra-direction-2026-12-13.md#decided-by-the-owner) |

## The research in four lines

- **Terms of service:** the unmodified `claude` program on the owner's own login is allowed, scripted use included; Agent SDK and ACP wrappers are grey; Codex on a ChatGPT login in automation is discouraged and never for public repositories ([frameworks research](../archive/2026-12/02-research/factory-frameworks-research-2026-12-13.md#1-terms-of-service)).
- **Tools built for coding agents:** Cezar and Multica come closest, and none does it all; GitHub's required reviewers work only on public repositories on non-enterprise plans ([frameworks research](../archive/2026-12/02-research/factory-frameworks-research-2026-12-13.md#3-recommendation), [engines research](../archive/2026-12/02-research/workflow-engines-research-2026-12-13.md#3-a-general-engine-with-cli-steps-or-the-tools-built-for-coding-agents)).
- **General engines:** Mastra fits (Apache-2.0, a SQLite file, suspended runs survive a reboot), with limits: a crashed step re-runs from its start, cron is best-effort, there is no webhook intake, and releases come almost daily; Hatchet is the runner-up ([engines research](../archive/2026-12/02-research/workflow-engines-research-2026-12-13.md#1-mastra)).
- **Hermes Agent** is not a factory (no deterministic flows, defaults that break Anthropic's terms); at most a chat front door later. **Skills:** Addy as the base, Matt and Superpowers grafted, gstack's destructive-command guard borrowed ([Hermes research](../archive/2026-12/02-research/hermes-agent-research-2026-12-13.md#4-verdict), [ways of working research](../archive/2026-12/02-research/ways-of-working-research-2026-12-13.md#what-gstack-changes)).

## Lessons from real use

From Factory V0's Friction Reports on Media MCP. Each lesson is one or more reports.

| # | Lesson | Evidence |
|---|---|---|
| 1 | **Guard `main` by machine, not by care.** A batch branch was merged into `main` by mistake from GitHub's own suggestion (rated Critical) | [report](../archive/2026-12/05-friction-inbox/2026-12-07-batch-branch-merged-into-main-during-planning.md) |
| 2 | **A separation is only as good as its isolation.** The blind Implementer and Tester shared one scratch folder; the separation rested on agents not looking (Critical) | [report](../archive/2026-12/05-friction-inbox/2026-12-07-blind-engineers-share-one-scratch-folder.md) |
| 3 | **Pin every tool an agent runs.** A bare `npx biome` installed and ran an unrelated package; agents kept using unpinned `npx` after the fix (both Critical) | [report](../archive/2026-12/05-friction-inbox/2026-12-09-bare-npx-fetched-an-unrelated-package.md), [seen again](../archive/2026-12/05-friction-inbox/2026-12-11-agents-still-run-pnpm-and-vitest-through-npx.md) |
| 4 | **A rule in prose gets broken; enforce it in tooling.** Agents edited source and records with Python string replaces despite the rule | [Implementer](../archive/2026-12/05-friction-inbox/2026-12-10-implementer-edited-source-with-a-python-script.md), [Team lead](../archive/2026-12/05-friction-inbox/2026-12-11-team-lead-edited-a-record-with-a-python-replace.md) |
| 5 | **An agent's inputs must be assembled exactly.** Runs saw other sides' files, old records and the session's own instruction files; a Task's contract was missing from the commit its worktree started from | [leaking sides](../archive/2026-12/05-friction-inbox/2026-12-08-behaviour-check-sides-leak-into-runs.md), [missing contract](../archive/2026-12/05-friction-inbox/2026-12-10-task-contract-not-in-the-tasks-starting-commit.md) |
| 6 | **Usage windows are a hard limit.** A Codex Plus team used a 5-hour window in 12 to 30 minutes; resuming after the reset worked | [report](../archive/2026-12/05-friction-inbox/2026-12-04-codex-plus-allowance-runs-out-in-minutes.md) |
| 7 | **An unattended run stops at whatever its environment cannot do.** A cloud session could not tag, set secrets or merge to `main`; sub-agents lacked the tools their profiles named | [cannot tag](../archive/2026-12/05-friction-inbox/2026-12-11-cloud-sessions-cannot-tag-set-secrets-or-merge-to-main.md), [cannot run Delivery](../archive/2026-12/05-friction-inbox/2026-12-07-delivery-cannot-run-as-written-in-a-cloud-session.md) |
| 8 | **Review big changes in small pieces.** One change of about 100 files took nine review rounds of 120k to 210k tokens each, as fixes opened new findings | [nine rounds](../archive/2026-12/05-friction-inbox/2026-12-06-form-check-of-a-large-change-took-nine-rounds.md), [fixes open findings](../archive/2026-12/05-friction-inbox/2026-12-10-form-check-fixes-open-new-findings-to-the-pass-limit.md) |
| 9 | **The process must agree with what the owner wants to be asked.** A round limit sent a cheap decision to the owner, against the owner's rule that the Manager decides | [report](../archive/2026-12/05-friction-inbox/2026-12-07-approval-round-limit-sends-a-cheap-decision-to-the-owner.md), [owner preferences](../archive/2026-12/07-other/OWNER-PREFERENCES.md#what-reaches-the-owner) |

## Open questions

| Question | Where it was raised |
|---|---|
| Does Mastra run on the Pi 5 (arm64), and how long does a step take to re-run after a crash? The spike settles it | [the spike](../archive/2026-12/01-direction/factory-mastra-direction-2026-12-13.md#the-spike) |
| Mastra or a fallback (Cezar, Hatchet), on the spike's evidence | [next steps](../archive/2026-12/01-direction/factory-mastra-direction-2026-12-13.md#next-steps) |
| How GitHub reaches the Pi: Tailscale Funnel, Cloudflare Tunnel or polling | [open questions](../archive/2026-12/01-direction/factory-mastra-direction-2026-12-13.md#open-questions) |
| Is Mastra's Studio enough on a phone, or does the factory need its own view? | [open questions](../archive/2026-12/01-direction/factory-mastra-direction-2026-12-13.md#open-questions) |
| The workflow format, and the contract between `jz-factory` and `jz-way` (a "workflow contract" ticket was proposed and parked by the owner, to discuss later) | (owner, 13 Dec, after the archive) |
| Does `jz-way` keep the `.work/` convention, and in what detail? | [Mastra direction, 8](../archive/2026-12/01-direction/factory-mastra-direction-2026-12-13.md#decided-by-the-owner) and decision 15 above |
| The playbooks' final skill picks; whether to trial gstack's `/review` | [open questions](../archive/2026-12/01-direction/factory-mastra-direction-2026-12-13.md#open-questions) |
| Where Codex adds value next to Claude | [open questions](../archive/2026-12/01-direction/factory-mastra-direction-2026-12-13.md#open-questions) |
| Which of D1 to D64 and which chapters survive; the Mastra direction planned a rewrite of the book after the spike, and the split into repositories has not yet said where that rewrite lands | [what this replaces](../archive/2026-12/01-direction/factory-mastra-direction-2026-12-13.md#what-this-replaces) |
| When Agent Exams is built, and in which repository | [Agent Exams README](../archive/2026-12/06-agent-exams/README.md), [direction record, 4](../archive/2026-12/01-direction/factory-direction-2026-12-13.md#decided-by-the-owner) |
| How a change to the plan is handled (a "Roadmap Change Proposal": the default answer is "later", unless doing it now saves time overall) | [direction record](../archive/2026-12/01-direction/factory-direction-2026-12-13.md#for-the-roadmap-session) |
| Where packages come from and how one is trusted, if a package system comes later | [vision note](../archive/2026-12/01-direction/factory-modularity-vision-2026-12-13.md#open-questions) |

## How to use the archive

- **Start here,** then read [the manifest](../archive/2026-12/MANIFEST.md): what each folder holds, its source commit, and what was left out.
- **The archive is frozen.** Never edit it. Links inside archived files point to their original places in the Media MCP repository and may break; follow the manifest's source link instead.
- **For the newest thinking,** read [the Mastra direction](../archive/2026-12/01-direction/factory-mastra-direction-2026-12-13.md) first; it overrules the direction record, the vision note and the core design where they differ.
- **For the evidence,** read the [four research reports](../archive/2026-12/02-research/workflow-engines-research-2026-12-13.md) (the engines report links the others). Their facts were checked on 13 December 2026; re-check the terms of service before relying on them.
- **For a decision number (D1 to D64),** look it up in [the book's decisions](../archive/2026-12/03-book/decisions.md), then check the table above for whether it still stands.
- **For what goes wrong in practice,** search [the friction inbox](../archive/2026-12/05-friction-inbox/README.md) by file name.
- **For how the owner wants to work with agents,** read [the owner preferences](../archive/2026-12/07-other/OWNER-PREFERENCES.md).
