# The factory as a core plus packages

Started 13 December 2026, from a design conversation between the owner and Claude as co-founder.

**Status: vision, agreed in direction, not decided in detail.** Nothing here changes version 1 of the factory. One proposal touches version 1 (see [A proposal for version 1](#a-proposal-for-version-1)); it is not decided.

## Read this first

**Who this is for.** The agent, or the owner, who plans the factory's work after version 1. Version 1 is the plan in [the book's chapter 18](jz-factory-book/18-roadmap.md): slices 0 to 9, ending when two apps are built and hosted (decision D7).

**When to act on it.** Not before version 1's roadmap is finished. Until then this file is a note, and an idea that belongs here waits here, not in a version 1 slice.

**How to use it when that time comes:**

1. Check what changed since 13 December 2026. The factory may have moved to its own repository. Find the factory's glossary, its Phase files, HQ's code and the book's decision list (`decisions.md`) in their current place.
2. Check whether the proposal for version 1 was taken: does HQ's code name any Phase, Stage, Step or role? The answer changes the size of milestone 3.
3. Read [the glossary](#glossary) below. Its terms are fixed; use them.
4. Your next milestone is the first one in [the milestones](#the-milestones) whose "done when" is not yet true. Plan it the way factory work is planned at that time.

## The problem

Version 1 of the factory is fixed on purpose. Its README says "the roles, the Phases and the shape of every instruction are fixed", and a project changes only its Project Choices ([factory README](../../jz-software-factory/README.md)). That is right for proving one design on two apps and the Golden Example. In version 1, the Playbook (the flow) and the Company Protocol (the roles) are nailed into the factory: they are its only flow and its only roles.

The owner wants, after version 1, to:

- swap, upgrade or remove any part of the factory: a Phase, a check, a role, the whole Company Protocol;
- add parts from outside, such as [the Examination System](#the-acceptance-test-the-examination-system);
- run matrix experiments: the same work through different setups, compared on cost, time and quality;
- share parts with other people;

and do each of these **without a new architectural decision each time**.

## The rule that decides success

> Adding, swapping, upgrading or removing a part is a package change: install, configure, remove. If it needs an edit to the core, an edit to another package, or a new design decision, the architecture failed for that part.

Every milestone below is checked against this rule.

## The model we copy: pi

The factory copies the architecture and the vocabulary of **pi**, the open-source coding-agent harness (pi.dev; npm package `@earendil-works/pi-coding-agent`, formerly `@mariozechner/pi-coding-agent`). In this file "pi" always means that harness, never the Raspberry Pi the book runs on.

**How pi works.** pi has a small core: the agent loop and four tools (read, write, edit, bash). Everything else is a **resource** of a few fixed types: extensions, skills, prompt templates and themes. A **package** bundles resources. It declares them in `package.json` under a `pi` key, or in conventional folders (`extensions/`, `skills/`, `prompts/`, `themes/`). A package comes from npm, from git or from a local path. `pi install` and `pi remove` record it in **settings**: global settings for the machine, or project settings, which win when both name the same package. A versioned package is **pinned** and left alone by `pi update`. An **extension** is a code module that subscribes to **events** in the core's lifecycle. Some events can be **blocked**: the extension returns `{ block: true, reason }`. `pi config` turns single resources on and off.

**Why pi, and not VS Code, Vite or Hermes Agent.**

- pi's domain is closest: it is an agent harness, and its parts (skills, prompts, extensions that steer agents) are the factory's parts.
- pi has the two levels we need, and only those: the package (how a part travels) and the resource type (what a part is).
- pi's blocking events are exactly the factory's checks: a part that runs at a moment and can stop the flow.
- VS Code has the same shape (extensions, contribution points, activation events, extension packs) but a much larger surface built for an editor. Vite's plugins are hooks on a build pipeline. Hermes Agent (Nous Research) has plugins with lifecycle hooks, skills and toolsets, but splits them less cleanly. We borrow from these only where pi has no word.

## Glossary

**The naming rule.** Use pi's word. Where pi has none, use the most established word from a named source, and say which. Coin our own word only when neither exists, and mark it "ours". Terms that the factory already defines (Step, Phase, Stage, Handover, Playbook, Company Protocol, HQ, Release Batch, Evaluation Case, Overlay Skill) keep the meaning in the factory's glossary.

| Term | Meaning here | Source |
|---|---|---|
| **Core** | What every installation has and no package can change. See [the core](#the-core) | pi ("core") |
| **Package** | The unit a part travels in: versioned, from npm, git or a local path, with a manifest that lists its resources | pi |
| **Resource** | One thing a package provides, of one resource type | pi |
| **Resource type** | A kind of resource the core knows how to load. pi's are extension, skill, prompt template, theme. The factory's are listed in [the resource types](#the-resource-types) | pi |
| **Manifest** | The part of a package that lists its resources and what it requires | pi ("a `pi` manifest") |
| **Extension** | A code module that subscribes to events, and may block them, add commands, or provide an engine. A check and a hook are both extensions; the factory has no separate words for them | pi |
| **Event** | A named moment the core announces, with a stated payload. An event that happens before an action can be blocked | pi |
| **Block** | What an extension returns to stop an action, with a reason | pi |
| **Settings** | The list of installed packages and their choices. Global settings cover every project on one factory installation; project settings (in the project's `.factory/` folder) win where both name the same package | pi |
| **Install, remove, update** | Adding a package to settings, taking it out, moving an unpinned package to its newest version | pi |
| **Pin** | Fixing a package to one version so that updates leave it alone | pi |
| **Enable, disable** | Turning one resource of an installed package on or off without removing the package | pi |
| **Lockfile** | One file per Release Batch that names the exact version of the core and of every package, and every choice. It grows out of D52's batch pins | npm |
| **Preset** | A package whose job is to bundle other packages and their settings into a ready start, such as "web app, defaults" | Babel |
| **Default packages** | The packages a new project gets when it names none: in the factory's case the default Playbook, the Company Protocol and the web app template | Plain words |
| **Matrix experiment** | The same Evaluation Cases run once per lockfile in a list, and the results compared | GitHub Actions ("matrix") |
| **Actor** | Who or what does a Step: deterministic code, an agent, or a human | Plain words |
| **Slot** | A named place in a Step ("approver", "builder", "blind tester") that the installed protocol fills with one of its roles | Ours: pi has no roles |
| **Resolved factory** | The one view of the factory in force for a Release Batch, produced from the core, the installed packages and the lockfile. It is what agents read | Ours |

## The target

### The core

**What earns a place in the core.** A thing is core only if one of these holds:

1. Every package needs it to fit with the others.
2. It protects a guarantee that must hold whatever is installed: safety, the owner's control, the truth of the record.
3. It makes runs reproducible and comparable.

Everything else is a package, including what the factory installs by default.

**The test:** the core holds no opinion about how software is made. It should run a flow that writes a book as well as one that builds a web app. If it could not, an opinion has leaked into it.

**The core grows by promotion.** A thing moves into the core only when two packages need it and cannot share it any other way, or when a guarantee would break without it.

**The core's interfaces cost the most to change.** The Step contract, the manifest format and the event names are promises to every package. They get the most care of anything in the factory, and a version of their own.

| # | Part of the core | Why it is core | What stays out of it |
|---|---|---|---|
| 1 | **The orchestrator**: deterministic code in HQ that runs the graph of Steps a Playbook declares. Given the same state and the same recorded event, it makes the same transition | Rules 1 and 3 | What the graph is: the Playbook's. Who chooses a branch: an agent may, but its choice enters as a recorded Step outcome, so the run can be replayed |
| 2 | **The Step contract**: what a Step accepts; its outcomes and what each hands over; a Done when the orchestrator can check; the slot that does it; at most one skill; the capabilities it needs; its limits (time, tokens, retries); its Owner Needed Marker. A Step is the smallest unit, and nobody goes below it | Rule 1 | The Steps themselves |
| 3 | **One recursive group**: a group holds Steps or other groups, in an order or a graph, with one Handover in and one out | Rule 1 | The names Phase, Stage and Flow: those are labels a Playbook gives its levels, so a Playbook can add a level above Phase without the core knowing |
| 4 | **State, the event log and the artifact store**: append-only events, each Step's Handovers in Git, recovery after a crash | Rules 2 and 3 | What the artifacts mean |
| 5 | **Actors and slots**: the core knows the three kinds of actor and fills each slot through the installed protocol | Rule 1 | Roles: a role is the protocol's |
| 6 | **Asking a human**: ask, wait, remind, time out, take the default, record the answer | Rules 1 and 2 | Which questions, and to whom |
| 7 | **Capabilities and the sandbox**: a Step declares what it needs (read the repository, run code, reach the network, push through the Git keeper) and the core grants or refuses it. The safety guarantees D64 gives to HQ: only the Git keeper pushes, no secret reaches an agent, agents cannot change CI, the `main` guard | Rule 2 | Git branching, review loops, and separations that are quality opinions, such as the blind Tester |
| 8 | **The owner's controls and budgets**: pause, resume, abandon, spending caps | Rule 2: they work whatever is installed | How a flow reacts to a pause |
| 9 | **Interfaces for the outside**: the engine interface (start, prompt, wait, status, stop an agent) and the event stream and API that user interfaces read | Rule 1 | Claude Code, Codex and Herdr adapters, the Web App, Pushover: all packages |
| 10 | **The package system**: the resource types, the manifest format, settings, the loader that checks that packages fit and renders the resolved factory, the events and their payloads, the core's own version | Rule 1 | Any particular package |
| 11 | **The lockfile** | Rule 3 | |

### The resource types

| Resource type | Holds | First example |
|---|---|---|
| Playbook | The flow: groups and Steps, their Handovers and outcomes, the slots they name | The default Playbook (version 1's `playbooks/default/`) |
| Protocol | The roles, which slots each fills, what each may do, the separations that are quality opinions | The Company Protocol (version 1's `protocols/company/`) |
| Skill | One skill a Step can name | A former Overlay Skill |
| Prompt template | A brief or prompt a Step gives its agent | The Playbook's briefs |
| Extension | Code: checks and hooks on events, commands, engine adapters | The book Examination's check |
| Product template | A golden path: the kind of product built and where it runs | The web app template on Vercel and Neon |

### Three ways in, by depth

1. **Use a preset.** "I want a web app." No choices beyond the Init Questions.
2. **Change parts.** Install an extension, swap the engine for one role, disable a resource, replace one Playbook.
3. **Replace whole layers.** A different protocol, a different Playbook, a new product template.

### What already points this way

| Version 1 seed | Where | What it gives |
|---|---|---|
| The Playbook and the Company Protocol are separate folders; a Playbook names the protocol it runs on | D64 | Two resource types already |
| HQ enforces the safety guarantees, not the files | D64 | The core's line, already drawn for safety |
| HQ derives the next Step from the Playbook graph and the Step's outcome | D58 | The orchestrator |
| Pins per batch, upgrades at Milestone boundaries | D52 | The start of the lockfile |
| Overlay Skills | [Step Template](../../jz-software-factory/templates/step-template.md#changing-or-adapting-a-skill) | Changing a part without editing the installed original |
| The engines file | [chapter 4](jz-factory-book/04-running-agents.md) | Engines as a swappable part |
| A Step has no children and at most one skill | Step Template | The smallest unit |
| Evaluation Cases and the Evaluation Benchmark | [factory-evaluation.md](../../jz-software-factory/factory-evaluation.md) | The fixed input of matrix experiments |

### The acceptance test: the Examination System

The owner's idea. Agents sit an exam on the book, the project's source of truth. If they cannot answer from it, the book is rewritten. As a side effect, the factory learns which engine and model is best for each role.

As packages it is two things:

- **An extension** on the event "the book changed": several agents answer questions written from the book. Below a set score it blocks, and opens a Work Request to rewrite the unclear sections.
- **A matrix experiment**: the same exam under several lockfiles that differ only in engine and model, so the engines setting is chosen from evidence.

When this package installs and works with no change to the core or to the default packages, the architecture passes.

## The gaps between version 1 and the target

1. **Roles are named everywhere.** Every Phase and Step file names a role (Manager, Team lead, Tester). Removing the Company Protocol would mean editing every Phase file. The fix: Steps name slots, and a protocol fills them.
2. **Safety and opinion are mixed.** "No agent sees a secret" is safety and belongs in the core. "The Tester never sees the Implementer's code" is an opinion of the Company Protocol. Each separation and guard has to be sorted into one or the other.
3. **No part states its contract in a form a loader can check.** The factory is "instructions that agents read", with "no configuration parser". Each part needs a small manifest: what it accepts, hands over, requires and provides. The prose stays what agents read.
4. **Agents would read N packages.** They should read one resolved factory per Release Batch, as easy to read as version 1's files.
5. **Events have no stable names.** HQ already records events (D30), but outside parts cannot subscribe until each event has a fixed name and payload. pi's naming style fits: `step_start`, `step_end`, and `before_` events that can be blocked.
6. **This is not an agent harness of our own.** D1 (no harness of our own) still holds. The packages live in the factory's process layer, above Herdr and the engines.

## The milestones

In order. Each one ends with something that works, and none starts before the one above it is done. Each is also checked against [the rule that decides success](#the-rule-that-decides-success).

| # | Milestone | Done when |
|---|---|---|
| 1 | **Sort the rules.** List every guard, separation and limit in the factory and HQ, and mark each core (safety, the owner's control, the truth of the record) or package opinion (Playbook or protocol) | The list covers every rule, and the owner has approved it |
| 2 | **Write the core's contract.** The Step contract, the recursive group, actors and slots, the events and their payloads, the manifest format, settings and the lockfile | The owner has approved it after review, and the Examination System can be described in it with nothing missing |
| 3 | **Slots instead of role names.** The default Playbook names only slots; the Company Protocol fills them; HQ's code names no Phase, Stage, Step or role | A check finds no role name in the Playbook and none of these names in HQ's code, and an Evaluation Case run on the old and the new version gives the same result |
| 4 | **Packages and the loader.** The default Playbook, the Company Protocol, the skills and the web app template become packages; settings, the lockfile and install, remove and update work; the loader renders the resolved factory | The factory runs from installed default packages, with nothing nailed in; removing the protocol fails at load time with a clear message naming the empty slots, not in the middle of a run |
| 5 | **Extensions and events.** HQ announces the events of milestone 2; an extension can subscribe and block | A sample extension blocks a Step, and HQ's code did not change to allow it |
| 6 | **Matrix experiments.** Run Evaluation Cases once per lockfile and compare cost, time and quality | One case has run under two lockfiles, and the comparison is recorded |
| 7 | **The first outside package: the Examination System** | It installs and works with no change to the core or to the default packages |
| 8 | **A second protocol or Playbook**, such as the lighter mode for small projects on the book's Later list | A project runs on it, installed as a package |

## A proposal for version 1

**Not decided.** Proposed to the owner on 13 December 2026.

Slice 2 of the version 1 roadmap builds HQ's core: the event log, the states and guards, and "Step outcomes and the Playbook graph in HQ" (D58). The proposal: HQ reads the graph, each Step's outcomes and the roles from the Playbook's and the protocol's files as data, and HQ's code names no Phase, Stage, Step or role. Built that way from the start it costs about the same. Added later, it means rewriting HQ's core, and it is the largest part of milestone 3.

Apart from this, version 1 takes nothing from this file. When a version 1 choice would make one of [the gaps](#the-gaps-between-version-1-and-the-target) wider at no gain, say so at the time.

## Open questions

- What is a Flow: a named run of Phases (a hotfix flow that skips Planning), or something else? Under the recursive group, it may need no core support at all.
- Is a product template a resource type of its own, or a kind of preset?
- Where do packages come from, and how is one trusted? pi warns that a package runs with full system access. A factory package steers unattended agents, so the bar is higher.
- How much of the loader is HQ, and how much is a step run before a Release Batch starts?

## Sources

- [pi: packages](https://unpkg.com/@mariozechner/pi-coding-agent@0.73.1/docs/packages.md) and [pi: extensions](https://unpkg.com/@mariozechner/pi-coding-agent@0.73.1/docs/extensions.md), version 0.73.1
- [A deep dive into Pi](https://flaviocopes.com/pi/)
- [Hermes Agent documentation](https://hermes-agent.nousresearch.com/docs)
