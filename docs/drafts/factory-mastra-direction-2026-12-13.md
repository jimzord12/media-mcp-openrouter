# Factory direction: Mastra as the engine, a slim HQ around it

A design record of the owner's decisions on 13 December 2026, in the factory design session (Claude as co-founder), after a day of research. Nothing here is a rule. It says what was decided, what is only recommended, and what comes next.

**Status: agreed in direction by the owner. Not yet proven: [the spike](#the-spike) proves it.**

## What this replaces

- **[The factory core design](factory-core-design-2026-12-13.md) is paused.** It designed a flow engine of the factory's own: Steps, groups, loops, waits, a loader. [Mastra](https://mastra.ai)'s workflows already do most of that, so the factory does not write its own engine.
- **[The direction record](factory-direction-2026-12-13.md)'s order of work** (design the core, bring it into the book, write "the factory in 10 minutes", then the roadmap) is replaced by [the next steps below](#next-steps).
- **[The book](jz-factory-book/README.md) is not retired.** Its problem, its safety design and its golden path stand. After the spike, it is rewritten around this direction, with the [mapper below](#what-mastra-replaces-in-the-book) as the guide.

## The research behind it

All in `docs/drafts/`, dated 13 December 2026:

| Report | Question | What it found |
|---|---|---|
| [ways-of-working-research](ways-of-working-research-2026-12-13.md) | Which public skill collections should the owner's playbooks be built from? | Superpowers, Addy Osmani's agent-skills, Matt Pocock's skills, pstack and gstack compared; Addy as the base, plus Matt and Superpowers |
| [factory-frameworks-research](factory-frameworks-research-2026-12-13.md) | What do the terms of service allow on subscriptions, and which tools built for coding agents fit? | The unmodified `claude` program on one's own login is allowed, scripted use included; Cezar and Multica come closest; no tool does all of it |
| [workflow-engines-research](workflow-engines-research-2026-12-13.md) | Can a general workflow engine, Mastra above all, be the factory's engine? | Yes: Mastra, with steps that start the CLI; Hatchet is the runner-up |
| [hermes-agent-research](hermes-agent-research-2026-12-13.md) | Can Hermes Agent be the factory? | No: no deterministic flows, and its defaults use subscriptions in ways Anthropic forbids. At most a chat "front door" later |

## Decided by the owner

1. **Two parts.**
   - **The way of working:** playbooks made mostly of skills from popular collections, plus **the golden path**, the owner's opinions those skills lack: the stack, GitHub flow, a protected and always-deployable `main`, feature flags, versioning, infrastructure.
   - **The factory:** a server that runs those playbooks unattended, 24/7, started by events: a GitHub issue, a pushed task, a monitoring alert, a schedule.
2. **Keep the factory; do not write its flow engine.**
   - **Mastra's workflows are the engine.** Mastra is a TypeScript library; its building blocks are `.then`, `.branch`, `.dountil`, `.foreach`, and `suspend` and `resume`.
   - **The factory's HQ becomes a slim Mastra app:** one Node service on the Raspberry Pi. Mastra runs the flows. The owner's own code does the agent step, the containers, the Git keeper, event intake, usage windows and the safety rules.
3. **Subscriptions only. Agents are the unmodified CLIs**, `claude -p` and `codex exec`, started as programs inside a container, on the owner's own login.
   - **Never used for agents:** Mastra's own agents, Claude "model provider" packages for Mastra or the AI SDK, and Hermes's Claude login.
   - **Why:** each of those needs an API key, or runs in the grey or forbidden zone of [Anthropic's terms](https://code.claude.com/docs/en/legal-and-compliance).
4. **The engine drives the flow, with a fresh agent per Step.**
   - **What it replaces:** the book's D2 ("agents decide, HQ executes"), together with its standing Manager and Team leads, `hq wait --for`, restoring roles after a reboot, and the mailbox CLI for starting work.
   - **What it settles:** D41 (standing roles or a fresh agent per Step), in favour of a fresh agent per Step.
   - **What it makes come true:** the book's Later-list item "HQ drives the flow".
5. **Containers are stateless.** An agent step reads its context from the repository and writes its results back, in Git. Nothing an agent needs lives only in a container.
6. **Product repositories are private, with GitHub Pro** (about $4 a month).
   - It protects `main` on private repositories, which replaces D53's "HQ alone guards `main`".
   - Both Claude Code and Codex may run. OpenAI advises against Codex on a ChatGPT login in automation on public repositories.
7. **Every ship bumps the version and writes the changelog.**
   - **Where it lives:** the ship step of every playbook.
   - **How:** semantic versioning, through a popular release tool such as Changesets or release-please, chosen when the golden path is written.
   - **Where it came from:** gstack's ship step, which bumps a version and writes a changelog on every ship.
8. **The `.work/` convention replaces Backlog.md (the idea agreed; the details later).**
   - **The layout:** a folder per kind of run (`features/`, `bugs/`, `enhancements/`); in it, a folder per item with its `spec.md`; under that, a folder per task with `task.md`, notes and review reports.
   - **Status:** in each file's front matter, found by search, with no index file.
   - **Where it lives:** a feature's folder is made on its branch and merged with its pull request, so `main` keeps the history of every feature.
   - **What it gives:** containers stay stateless, and reviews and notes have a home.
   - **Prior art:** [GitHub spec-kit](https://github.com/github/spec-kit) (`specs/<feature>/`), Kiro (`.kiro/specs/<feature>/`), Superpowers (`docs/superpowers/specs/`).

## Recommended, not yet decided

- **The skills for the playbooks** ([the research](ways-of-working-research-2026-12-13.md#recommendation)):
  - Addy Osmani's agent-skills as the base.
  - Matt Pocock's skills for interviewing, tickets and review.
  - Superpowers for debugging and verification.
  - gstack's destructive-command guard on the factory.
  - gstack's `/review`, tried against Matt's code-review.
  - Single skills copied and pinned in `skills-lock.json`, never whole plugins, with a `golden-path` folder of the owner's own on top.
- **What unattended work depends on.** Not the flows alone. It needs four things:
  - **The flows:** every approval step is a stop.
  - **What the agents read:** a vague task gives a vague result.
  - **Checks a machine can trust:** tests, type checks, CI, a review verdict. A flow can only decide on its own from what it can measure.
  - **The slim HQ's resilience:** waiting out usage limits, re-running a step safely, noticing a stuck run and telling the owner.
- **Fallbacks:**
  - Cezar, if building the slim HQ turns out slower than expected.
  - Hatchet, if Mastra's durability is not enough (a step cut off by a crash re-runs from its start).
  - Hermes Agent, at most a chat front door later.

## The picture

Using an example: a to-do app (Next.js), and one playbook, **plan → implement → test → ship**.

### On the Raspberry Pi

```text
Raspberry Pi
├── Docker
├── factory          the slim HQ: a Node app using Mastra, run by systemd
│   ├── playbooks/      the workflows
│   ├── intake          a web route that receives GitHub webhooks
│   ├── agent step      code that starts an agent container
│   ├── notifier        "your approval is needed"
│   └── factory.db      Mastra's run state (one SQLite file)
├── git-keeper       a container holding the GitHub token; the only thing that pushes
├── agent image      git, Node, the claude and codex CLIs, the pinned skills
└── Tailscale        to reach Mastra's Studio UI from the phone
```

The subscription token is the only credential an agent container gets. The GitHub token never leaves the Git keeper.

### How a project joins

Once, `factory add github.com/<owner>/todo-app`:

1. **The Git keeper mirrors the repository** onto the Pi.
2. **A webhook is added on GitHub.** GitHub must reach the Pi at home, through a tunnel (Tailscale Funnel or Cloudflare Tunnel); otherwise the factory polls GitHub instead.
3. **A `.factory.yaml` is added to the repository.** It names the golden path and which events start which playbook.

### A playbook, as a Mastra workflow

```ts
const feature = createWorkflow({ id: 'feature' })
  .then(plan)            // agent step: writes the plan into .work/
  .then(approvePlan)     // suspends: waits for the owner's yes; survives a reboot
  .then(implement)       // agent step: the code and its tests
  .dountil(testAndFix,   // runs the tests; when red, an agent fixes; at most 3 rounds
           r => r.green || r.round === 3)
  .then(ship)            // version bump, changelog, pull request
  .commit();
```

Every agent step does the same, underneath:

1. Make a fresh worktree on the item's branch.
2. Run `docker run agent-image claude -p "<brief, skill, inputs from .work/>"`.
3. The agent commits and exits.
4. The Git keeper pushes the commit.

### One feature, start to finish

| # | What happens | Who | What the owner sees |
|---|---|---|---|
| 1 | A new `.work/features/0007-due-dates/spec.md` with `status: ready` is pushed; GitHub tells the Pi; intake starts a `feature` run | GitHub, then the factory | The run appears in Studio |
| 2 | **plan:** an agent reads the spec and writes the tasks into `.work/`, on branch `0007-due-dates` | An agent container | — |
| 3 | **approvePlan:** the run suspends, and a notification with a link goes out | The factory | 📱 "Plan for 0007 ready" |
| 4 | The owner approves, or rejects with a note | The owner | — |
| 5 | **implement:** a fresh agent writes the code and its tests, and commits | An agent container | — |
| 6 | **testAndFix:** the tests run; when red, an agent fixes; at most 3 rounds, then the owner is asked | Containers | Only if stuck |
| 7 | **ship:** version bump, changelog, status set to done, a pull request through the Git keeper | An agent, the Git keeper | 📱 "PR #34 ready" |
| 8 | The owner reviews and merges; agents never merge, and `main` is protected | The owner | — |

**After a reboot:** at step 4 the run is still waiting when the Pi is back; at step 5 the step starts again in a fresh worktree.

## What Mastra replaces in the book

| The book's part | With Mastra | Still the factory's own |
|---|---|---|
| The Playbook graph: Phases, Stages, Steps ([chapters 11, 15, 16](jz-factory-book/11-phases.md)) | Mastra workflows; nested workflows for Phases and Stages | Writing the playbooks |
| Moving on from a Step's outcome (D58) | `.branch()` on the step's result | — |
| Loop limits: 3 red Refereeing Rounds, the Rigor limit (D58) | `.dountil()` with a counter | — |
| Once per Milestone, once per Task | `.foreach()`, with a limit on how many run at once | — |
| The seven Step states, the roll-up, the live view ([chapters 12](jz-factory-book/12-states.md) and [17](jz-factory-book/17-web-app.md)) | Mastra's run and step status, and Studio's graph view | A phone-friendly view, if Studio is not enough |
| Runtime events in SQLite (D30) | Mastra's run storage (libSQL) | — |
| Recovery after a crash or reboot | Mostly Mastra: suspended runs survive; a running step re-runs from its start | Every step safe to re-run: a fresh worktree per attempt |
| Asking the owner and waiting: Blockers, Brief Approval (D37, D56) | `suspend()` and `resume()`, which survive a reboot | The notification and an approve link |
| A time-out with a default (D56's 24-hour wait) | Partly: a sleep in parallel with the wait | A little glue |
| Schedules | Mastra's schedules (best-effort) | — |
| Webhook intake (issues, alerts, pushed work items) | Not in Mastra | A small route that starts a run |
| Starting an agent with its context pack: Herdr and Claude Code (D19, [chapters 4](jz-factory-book/04-running-agents.md) and [14](jz-factory-book/14-know-how.md)) | Not in Mastra | The agent step: run `claude -p` with the brief, the skill and the inputs, and read its result |
| Agent containers, two kinds (D27, D44) | Not in Mastra | `docker run` per step or per item |
| The Git keeper: only it pushes; `main` guarded (D32, D47, D53) | Not in Mastra | Kept as designed; GitHub Pro now protects `main` too |
| No secrets in agents; agents cannot change CI (D35, D48) | Not in Mastra | Kept as designed |
| Waking agents after a usage limit (D17) | Partly: `sleepUntil(reset)` | Detecting the limit in the CLI's output |
| Pause, resume, abandon (D50) | Partly: cancel a run, pause schedules | Glue that stops new steps while paused |
| The `hq` and `jzf` CLIs, and the mailbox (D31, D63) | Mostly gone: agents no longer ask HQ to start work | A thin CLI over Mastra's API |
| Pins and upgrades at Milestone boundaries (D52) | Not in Mastra | Pin the workflow version per run |
| Login slots (D49, D51, D54) | Not in Mastra | Kept as designed |

In short:

- **Mastra takes over** the flow-engine half of the book's HQ: slice 2, and much of slice 3.
- **The factory keeps** the safety half: containers, the Git keeper, secrets, login slots. That half is what no other project offers.

## The spike

**Question:** does this direction work on the owner's own machine, end to end, for one item?

**What it builds:**

- One `feature` workflow (plan → approval → implement → test and fix → ship) in a small Mastra app.
- An agent step that runs `claude -p` in a Docker container, on a subscription token from `claude setup-token`.
- A webhook route.
- The Git keeper's push, and a pull request.
- A notification with an approve link.

**Its test subject:** a throwaway private repository. Never a real product.

**Done when:**

1. A pushed `.work/features/<item>/spec.md` starts a run on its own.
2. The run pauses for approval, survives a reboot of the machine while paused, and resumes on approval.
3. Agents in containers write the code and the tests; a red test run is fixed by an agent within the round limit.
4. A pull request opens, with a version bump and a changelog entry, pushed only by the Git keeper.
5. No GitHub token was ever inside an agent container.

**What it also settles:**

- whether Mastra runs on the Pi 5 (arm64);
- how GitHub reaches the Pi (a tunnel, or polling);
- how long a step takes to re-run after a crash.

## Open questions

- **How GitHub reaches the Pi:** Tailscale Funnel, Cloudflare Tunnel, or polling. The spike decides.
- **Studio or a phone view:** is Mastra's Studio enough on a phone, or does the factory need its own small view?
- **The `.work/` details:** names, IDs, front-matter fields, a small `work` CLI.
- **The playbooks:** their final skill picks, and whether to trial gstack's `/review`.
- **What survives of the book:** which of D1 to D64 and which chapters stand, change or go. The rewrite after the spike decides, using the mapper above.
- **Codex:** where it adds value next to Claude, now that private repositories allow it.

## Next steps

1. **The spike** above, in its own session, on the owner's go.
2. **Decide on the spike's evidence:** Mastra, or a fallback (Cezar, Hatchet).
3. **Rewrite the book** around the result. This replaces the pause on [the core design](factory-core-design-2026-12-13.md) and its brief for the book's writer.
4. **"The factory in 10 minutes":** one page for the owner, from the rewritten documents, as [the direction record](factory-direction-2026-12-13.md) planned.
5. **The roadmap,** as the direction record planned: one straight line, with a Roadmap Change Proposal for changes.
