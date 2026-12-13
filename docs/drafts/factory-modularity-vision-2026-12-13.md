# The factory as a core plus packages

Started 13 December 2026, from a design conversation between the owner and Claude as co-founder.

**Status: vision, agreed in direction, not decided in detail.** Nothing here changes the plan for version 1. One proposal touches version 1 and waits for the owner's decision: see [A proposal for version 1](#a-proposal-for-version-1).

## Three factories, and which one this file means

- **The first factory**: the JZ Software Factory in `jz-software-factory/`, which this repository runs today. Prose instructions that agents read, with no code.
- **Version 1**: its successor, designed in [the book](jz-factory-book/README.md) and built by [the book's chapter 18](jz-factory-book/18-roadmap.md), slices 0 to 9. Version 1 is finished when two apps are built and hosted (D7). It adds code: Factory HQ, containers, the Web App.
- **The target**: what this file describes, built after version 1.

"The book" in this file always means `docs/drafts/jz-factory-book/`. Decision numbers (D1 to D64) are the book's, in [decisions.md](jz-factory-book/decisions.md).

## Read this first

**Who this is for.** The agent, or the owner, who plans the factory's work after version 1. This file is one of the book's Later list items: the row "Lighter mode for small projects; a modular factory the init agent configures" in [chapter 9](jz-factory-book/09-version-1-scope.md), which points at the owner's long-term picture in [chapter 1](jz-factory-book/01-vision.md).

**When to act on it.** After version 1 is finished. Until then, an idea that belongs here is added here, not to a version 1 slice. The one exception is the proposal for version 1, which has to be decided before slice 2 starts.

**How to use it when that time comes:**

1. Check what changed since 13 December 2026. The factory may have moved to its own repository: find the book's glossary, its decisions, the Playbook and protocol folders, and HQ's code in their current place.
2. Check whether the proposal for version 1 was taken: does HQ's code contain the default Playbook's Step or role names, or the level words Phase or Stage? The answer changes the size of milestone 3.
3. Read [the glossary](#glossary) below.
4. Your next milestone is the first one in [the milestones](#the-milestones) whose "done when" is not yet true. Plan it the way factory work is planned at that time.

## The problem

The first factory is fixed on purpose. Its README says "the roles, the Phases and the shape of every instruction are fixed", and a project changes only its Project Choices ([first factory README](../../jz-software-factory/README.md)). Version 1 keeps that stance: one Playbook (the flow), one protocol (the roles), both in its own npm package. Other Playbooks and protocols wait on the Later list. That is right for proving one design on two apps and the Golden Example.

The owner wants, after version 1, to:

- swap, upgrade or remove any part of the factory: a Phase, a check, a role, the whole Company Protocol;
- add parts from outside, such as [the Comprehension Exam](#the-acceptance-test-the-comprehension-exam);
- run matrix experiments: the same work through different setups, compared on cost, time and quality;
- share parts with other people;

and do each of these **without a new architectural decision each time**.

## The rule that decides success

> Adding, swapping, upgrading or removing a part is a package change: install, configure, remove. If it needs an edit to the core, an edit to another package, or a new design decision, the architecture failed for that part.

Every milestone below is checked against this rule.

## The model we copy: pi

The target copies the architecture and the vocabulary of **pi**, the open-source coding-agent harness (pi.dev; npm package `@earendil-works/pi-coding-agent`, formerly `@mariozechner/pi-coding-agent`). In this file "pi" always means that harness, never the Raspberry Pi version 1 runs on.

**How pi works.** pi has a small built-in set: the agent loop and a few tools (read, bash, edit, write, and some search tools). Everything else is a **resource** of a few fixed types: extensions, skills, prompt templates and themes. A **package** bundles resources. It lists them in `package.json` under a `pi` key (its manifest), or puts them in conventional folders (`extensions/`, `skills/`, `prompts/`, `themes/`). A package comes from npm, from git or from a local path. `pi install` and `pi remove` record it in **settings**: global settings for the machine, or project settings, which win when both name the same package. A versioned package is **pinned** and left alone by `pi update`. `pi config` turns single resources on and off. An **extension** is a code module that subscribes to **events** in pi's lifecycle. Some events let it stop the action: `tool_call` is blocked with `{ block: true, reason }`, and the `session_before_*` events are cancelled with `{ cancel: true }`.

**Why pi, and not VS Code, Vite or Hermes Agent.**

- pi's domain is closest: it is an agent harness, and its parts (skills, prompts, extensions that steer agents) are the factory's parts.
- pi has the two levels we need, and only those: the package (how a part travels) and the resource type (what a part is).
- pi's events that stop an action are exactly the factory's checks.
- VS Code has the same shape (extensions, contribution points, extension packs) with a much larger surface built for an editor. Vite's plugins are hooks on a build pipeline. Hermes Agent (Nous Research) has plugins with lifecycle hooks, skills and toolsets, split less cleanly. We borrow from these only where pi has no word.

## Glossary

**The naming rule.**

1. A thing the book already names keeps the book's name, so nothing built in version 1 is renamed. Examples: Phase, Stage, Step, Playbook, Company Protocol, Factory HQ, golden path, Golden Example, Git keeper, Engine, Examination, Init Questions, Login slot, Provider slot, and the events `step.ready`, `step.started`, `step.finished`. Their meaning is in [the book's glossary](jz-factory-book/glossary.md) and chapters.
2. A term only the first factory defines keeps that meaning: Handover in [its glossary](../../jz-software-factory/GLOSSARY.md), Done when in its [Process Element Template](../../jz-software-factory/templates/process-element-template.md). Where the two glossaries differ (the first factory has five Phases, the book four), the book wins.
3. A new thing takes pi's word.
4. Where pi has none, it takes the most established word from a named source.
5. A word is coined only when none of these exists, and marked "ours".

| Term | Meaning here | Source |
|---|---|---|
| **Core** | What every installation has and no package can change. See [the core](#the-core). Not the first factory's "Factory Core" (its roles, Phases and templates, which the target puts in packages), nor "HQ core" in chapter 18's slice 2 (the part of HQ that slice builds) | Plain words |
| **Package** | The unit a part travels in: versioned, from npm, git or a local path, with a manifest. Not the book's "factory package" (chapter 3, component 2): in the target, that npm package holds the core and the default packages | pi |
| **Resource** | One thing a package provides, of one resource type | pi |
| **Resource type** | A kind of resource the core knows how to load. pi's are extension, skill, prompt template, theme. The target's are in [the resource types](#the-resource-types) | pi |
| **Manifest** | The part of a package that lists its resources. In the target it also states what the package requires and provides (for example "needs a protocol that fills the approver role slot") | pi, extended |
| **Extension** | A code module that subscribes to events, and may block them, add commands or provide an engine adapter. A check and a hook are both extensions; the target has no separate words for them | pi |
| **Event** | A named moment the core announces, with a stated payload. An event announced before an action lets an extension block it | pi |
| **Block** | What an extension returns to stop an action, with a reason. pi has two words, block and cancel; the target uses block for both | pi |
| **Settings** | The list of installed packages and their choices. Global settings cover every project on one factory installation; project settings, in the project's `.factory/` folder, win where both name the same package | pi |
| **Install, remove, update** | Adding a package to settings, taking it out, moving an unpinned package to its newest version | pi |
| **Pin** | Fixing a package to one version, so that updates leave it alone | pi |
| **Enable, disable** | Turning one resource of an installed package on or off, without removing the package | pi |
| **Repeating group** | A group that runs once for each item an earlier Step produced, such as once for each Milestone of the Milestone Map | Plain words |
| **Unit of work** | One pass through a repeating group. In the default Playbook: a Release Batch is one pass through the group of Delivery and Release, once for each batch Planning cut (Discovery and Planning run once per project, outside it); a Milestone is one pass through Delivery; a Task is one pass through the group of a Task's Steps. The book uses "Units of work" as a wider heading in its glossary, over Phase and Step too; here it means only these passes | The book, narrowed |
| **Run** | One pass through a Playbook's top group, from its first Step to its last. In the default Playbook, one project, from `jzf init` on | Plain words |
| **Lockfile** | One file per run that names the exact version of the core, of every package and of each tool D52 pins (the image, Claude Code), and every choice. It replaces D52's batch pins, and covers Discovery and Planning too. As under D52, it changes only at an upgrade boundary the Playbook marks (in the default Playbook, a Milestone boundary), so the records of each unit of work name the lockfile it ran with | npm |
| **Preset** | A package whose job is to bundle other packages and their settings into a ready start, such as "web app, defaults" | Babel |
| **Default packages** | The packages a new project gets when it names none: the default Playbook (with its briefs as prompt templates), the Company Protocol, the default skills (the pinned skill copies version 1 ships, [chapter 14](jz-factory-book/14-know-how.md)) and the web app golden path | Plain words |
| **Protocol** | A resource type: a set of roles, which role slots each fills, what each may do, and the separations that are quality opinions. The Company Protocol is the first one (D64 names "other protocols") | The book |
| **Golden path** | Also a resource type: one kind of product and its proven technical options | The book |
| **Orchestrator** | The deterministic part of Factory HQ that holds a Playbook's graph of Steps and derives the next Step from each recorded outcome (D58). Who starts that Step is not the orchestrator's choice: in version 1 an agent does (D2); "HQ drives the flow" is a separate row of [chapter 9](jz-factory-book/09-version-1-scope.md)'s Later list, and the target does not decide it | Plain words |
| **Handover** | What a Step or a group produces for the next one | The first factory |
| **Done when** | The exit check of a Step or a group, and who approves, if anyone. In the target, the orchestrator itself runs each part of it that a machine can test | The first factory |
| **Machine Step** | A Step whose actor is deterministic code, such as version 1's Records, Full Verification, and Merge and Tag (D53, D59). In the target, the Playbook binds each machine Step to a command of HQ, so HQ's code names its commands, not the Steps | The book |
| **Design book** | A project's design document that is its source of truth, as the book is for the factory itself | Plain words |
| **Group** | A part of a Playbook that holds Steps or other groups. The Playbook as a whole is the top group. Phase and Stage are the names the default Playbook gives its two named levels; its repeating groups are described under Unit of work | Plain words |
| **Container kind** | A kind of container the core runs actors in, with what it may do: in version 1, the control container (never runs product code) and the work container (D44) | The book |
| **Actor** | Who or what does a Step: deterministic code, an agent, or a human | Plain words |
| **Role slot** | A named place in a Step ("approver", "builder", "blind tester") that the installed protocol fills with one of its roles. The same pattern as the book's Provider slot, which the golden path fills with a provider | The book's "slot"; Web Components and Vue |
| **Capability** | Something a Step needs and the core grants or refuses: read the repository, run code, reach the network, push through the Git keeper | Plain words |
| **Engine interface** | What the core asks of any engine adapter: start an agent, prompt it, wait, report its status, stop it | Plain words |
| **Matrix experiment** | The same fixed input run once per lockfile in a list, and the results compared | GitHub Actions ("matrix") |
| **Resolved factory** | The one view of the factory in force in a run, produced from the core, the installed packages and the lockfile, and produced again when the lockfile changes at an upgrade boundary. HQ builds each Step's context pack from it (D19), so an agent reads no more than in version 1 | Ours |
| **Comprehension Exam** | The owner's "examination system", described [below](#the-acceptance-test-the-comprehension-exam). Not the book's Examination, which is a role checking another role's work. The owner's earlier note calls it a "comprehension gate" ([book-playbook-notes.md](book-playbook-notes.md), "Agents as readers too") | Ours |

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

**The core is not an agent harness.** D1 (no harness of our own) still holds. The core sits above Herdr and the engines, as Factory HQ does in version 1.

| # | Part of the core | Why it is core | What stays out of it | In version 1, and what is left |
|---|---|---|---|---|
| 1 | **The orchestrator.** Given the same state and the same recorded event, it makes the same transition | Rules 1 and 3 | What the graph is: the Playbook's. Who chooses a branch: an agent may, but its choice enters as a recorded Step outcome, so the run can be replayed | Yes (D58). Left: reading the graph as data (milestone 3) |
| 2 | **The Step contract**: what a Step accepts; its possible outcomes; the Handover it produces; a Done when the orchestrator can check; the role slot that does it; at most one skill; the capabilities it needs; its limits (time, tokens, retries); whether the owner is needed. A Step is the smallest unit, and nobody goes below it | Rule 1 | The Steps themselves | In prose, with outcomes in each brief (D58). Left: a contract a loader can check (milestones 2 and 4); the orchestrator checking Done when and enforcing limits (milestone 5) |
| 3 | **Groups**: a group holds Steps or other groups, in an order or a graph, and accepts one Handover and produces one. A group can ask the core for what it needs to run: its own branch, its own work container, an upgrade boundary | Rule 1 | The names of the levels and the units of work: a Playbook names them, so it can add a level above Phase without the core knowing | No: Phase and Stage are fixed, and HQ keys branches (D38), work containers (D44) and upgrades (D52) to the units of work Release Batch, Milestone and Task. Milestones 3 and 4 |
| 4 | **State, the event log and the artifact store**: append-only events, each Step's Handover in Git, recovery after a crash | Rules 2 and 3 | What the artifacts mean | Yes (D30, slice 2) |
| 5 | **Actors and role slots**: the core knows the three kinds of actor, and fills each role slot through the installed protocol | Rule 1 | Roles: they are the protocol's | No. Milestone 3 |
| 6 | **Asking a human**: ask, wait, remind, time out, take the default, record the answer | Rules 1 and 2 | Which questions, and to whom | Asking, waiting and recording, yes (D37). Left: time out and take the default ("Notify and wait" on the Later list). Milestone 5 |
| 7 | **Capabilities and the sandbox**: the container kinds and what each may do; the core grants or refuses each capability a Step declares, and keeps the safety guarantees D64 gives to HQ: only the Git keeper pushes, no secret reaches an agent, agents cannot change CI, the `main` guard | Rule 2 | Git branching, review loops, and separations that are quality opinions, such as the blind Tester | The safety guarantees, yes (D64, [chapter 20](jz-factory-book/20-pi-infrastructure.md)). Left: capabilities declared per Step. Milestone 5 |
| 8 | **The owner's controls and budgets**: pause, resume, abandon, spending caps | Rule 2: they work whatever is installed | How a flow reacts to a pause | Pause, resume and abandon, yes (D50). Left: spending caps (the budget-cap guard, D42, on the Later list). Milestone 5 |
| 9 | **Interfaces for the outside**: the engine interface, and the event stream and API that user interfaces read | Rule 1 | Claude Code, Codex and Herdr adapters, the Web App, Pushover: all packages | Yes: the engine interface ([chapter 9](jz-factory-book/09-version-1-scope.md), the Codex row) and the Web App's event stream ([chapter 3](jz-factory-book/03-components.md)) |
| 10 | **The package system**: the resource types, the manifest format, settings, the loader that checks that packages fit and renders the resolved factory, the events and their payloads, the core's own version | Rule 1 | Any particular package | No. Milestones 2, 4 and 6 |
| 11 | **The lockfile** | Rule 3 | | Batch pins (D52). Milestone 4 |

### The resource types

| Resource type | Holds | First example |
|---|---|---|
| Playbook | The flow: groups and Steps, their Handovers and outcomes, the role slots they name | The default Playbook (version 1's `playbooks/default/`) |
| Protocol | The roles, which role slots each fills, what each may do, the separations that are quality opinions | The Company Protocol (version 1's `protocols/company/`) |
| Skill | One skill a Step can name | A pinned skill copy version 1 ships ([chapter 14](jz-factory-book/14-know-how.md)) |
| Prompt template | A brief or prompt a Step gives its agent | The Playbook's briefs |
| Extension | Code: checks and hooks on events, commands, engine adapters | The Comprehension Exam's check |
| Golden path | One kind of product and its proven technical options | The web app golden path (Vercel and Neon) |

### Three ways in, by depth

1. **Use a preset.** "I want a web app." No choices beyond the Init Questions.
2. **Change parts.** Install an extension, swap the engine for one role, disable a resource, replace the Playbook.
3. **Replace whole layers.** A different protocol, a different Playbook, a new golden path.

### What already points this way

| Seed | Where | What it gives |
|---|---|---|
| The Playbook and the Company Protocol are separate folders; a Playbook names the protocol it runs on | Version 1, D64 | Two resource types already |
| HQ enforces the safety guarantees, not the files | Version 1, D64 | The core's line, already drawn for safety |
| HQ derives the next Step from the Playbook graph and the Step's outcome | Version 1, D58 | The orchestrator |
| Pins per batch, upgrades at Milestone boundaries | Version 1, D52 | The start of the lockfile |
| The engines file | Version 1, [chapter 4](jz-factory-book/04-running-agents.md) | Engines as a swappable part |
| The Step is the smallest unit of the flow | Version 1 (the book's glossary) and the first factory ([Step Template](../../jz-software-factory/templates/step-template.md)) | The unit nobody goes below |
| The Golden Example, "the factory's repeatable benchmark" | Version 1, D57, [chapter 18](jz-factory-book/18-roadmap.md) | The fixed input of matrix experiments |
| Overlay Skills: a changed skill under a new name, the installed one left untouched | The first factory, [Step Template](../../jz-software-factory/templates/step-template.md#changing-or-adapting-a-skill); not carried into the book | Changing a part without editing the installed original |
| Evaluation Cases | The first factory, [factory-evaluation.md](../../jz-software-factory/factory-evaluation.md); cut from version 1 by D40, on [chapter 9](jz-factory-book/09-version-1-scope.md)'s Later list | More fixed input for matrix experiments, if they come back |

### The acceptance test: the Comprehension Exam

The owner's idea. Agents sit an exam on a project's design book. If they cannot answer from it, the design book is rewritten. As a side effect, the factory learns which engine and model is best for each role.

As packages it is two things:

- **An extension** on the event before a change to the design book is merged: several agents answer questions written from the design book. Below a set score it blocks the merge and opens a Work Request to rewrite the unclear sections.
- **A matrix experiment**: the same exam under several lockfiles that differ only in engine and model, so the engines setting is chosen from evidence.

## The gaps between version 1 and the target

1. **Roles and units of work are named everywhere.** Each Phase and Step names a role (Manager, Team lead, Tester). Removing the Company Protocol would mean editing the whole Playbook. The fix: Steps name role slots, and a protocol fills them. HQ also names the units of work (Release Batch, Milestone, Task), keys branches, containers and upgrades to them, ties roles to container kinds (D44), and runs machine Steps by name. The fix: groups ask for branches, containers and upgrade boundaries; machine Steps bind to HQ's commands; the container kinds stay in the core, and the protocol says which kind each role runs in.
2. **Safety and opinion are mixed.** "No agent sees a secret" is safety and belongs in the core. "The Tester never sees the Implementer's code" is an opinion of the Company Protocol. Each separation and guard has to be sorted into one or the other.
3. **No part states its contract in a form a loader can check.** The Playbook and protocol are prose that agents read. Each part needs a small manifest: what it accepts, produces, requires and provides. The prose stays what agents read.
4. **Nothing assembles packages into one view.** HQ needs one resolved factory per run to build each Step's context pack from (D19), so that an agent reads no more than in version 1, however many packages are installed.
5. **Events are not a contract yet.** Version 1 names its events (`step.ready`, `step.started`, `step.finished` and others, [chapter 12](jz-factory-book/12-states.md), D58), and they keep those names. But they are HQ's internal record: their names and payloads are not published or versioned, no event comes before an action so that an extension could block it, and none covers a change to a design book.

## The milestones

In order. Each one ends with something that works, and none starts before the one above it is done.

| # | Milestone | Done when |
|---|---|---|
| 1 | **Sort the rules.** List every guard, separation and limit in the Playbook, the Company Protocol and HQ, and mark each core (safety, the owner's control, the truth of the record) or package opinion (Playbook or protocol) | The list covers every rule, and the owner has approved it |
| 2 | **Write the core's contract.** The Step contract, groups, actors and role slots, the events and their payloads, the manifest format, settings and the lockfile | The owner has approved it after review, and the Comprehension Exam can be described in it with nothing missing |
| 3 | **The flow as data.** The default Playbook names only role slots, names its levels and units of work, says which groups get their own branch, work container and upgrade boundary, and binds each machine Step to an HQ command; the Company Protocol fills the role slots and says which container kind each role runs in; HQ reads all of this from those files | The rename test: every Step, role, level and unit of work is renamed in the Playbook's and the protocol's files, and the graph HQ loads is the same apart from the names, with no change to HQ's code; no identifier or string literal in HQ's code equals one of those names, outside its command names; a search of the Playbook finds no role name; one Golden Example run finishes on it |
| 4 | **Packages and the loader.** The default packages become packages; settings, the lockfile, install, remove and update work; the loader renders the resolved factory | No Playbook, protocol, skill, prompt template or golden path file is read from outside an installed package; two installs from one lockfile give the same resolved factory; an update leaves a pinned package alone; removing the protocol fails at load time with a message naming the empty role slots, not in the middle of a run |
| 5 | **Complete the core.** The parts version 1 left out: capabilities declared per Step and granted by the core; the orchestrator running each machine-testable part of a Done when; per-Step limits on time and tokens; asking a human with a time-out and a default; spending caps | A Step that asks for a capability it did not declare is refused; a Step whose machine-testable Done when fails cannot finish; a Step over its time or token limit is stopped and recorded; an owner question with a time-out takes its default and records it; a run that reaches its cap starts no new Step |
| 6 | **Extensions and events.** HQ announces the events of milestone 2, as a published and versioned contract, including the events before an action; an extension can subscribe and block | A sample extension blocks a Step, and HQ's code did not change to allow it |
| 7 | **Matrix experiments.** Run the fixed input once per lockfile and compare cost, time and quality. The fixed input is the Golden Example, plus Evaluation Cases if they are back from the Later list by then | The Golden Example has had two runs, each under one lockfile from start to finish and the two lockfiles different, and the comparison is recorded |
| 8 | **The first outside package: the Comprehension Exam** | Installed in a test project with no change to the core or to the default packages, it blocks a design-book merge that scores below the set score and opens a Work Request |
| 9 | **A second protocol or Playbook**, such as the lighter mode for small projects on [chapter 9](jz-factory-book/09-version-1-scope.md)'s Later list | Installed as a package, with no change to the core, one run on it goes from its first Step to its last |

## A proposal for version 1

**Not decided.** Proposed to the owner on 13 December 2026. **Decide before slice 2 starts, and record the answer in [decisions.md](jz-factory-book/decisions.md).** The owner decides.

Slice 2 of chapter 18 builds HQ's core: the event log, the states and guards, and "Step outcomes and the Playbook graph in HQ" (D58). The proposal: HQ reads the graph, each Step's outcomes and the roles from the Playbook's and the protocol's files as data, and its code names no Phase, Stage, Step or role of the Playbook, except through the commands machine Steps run. The units of work (Release Batch, Milestone, Task) stay in HQ's code in version 1, because branches, containers and upgrades are keyed to them; they are left to milestone 3. The cost in slice 2 has not been measured. The owner weighs it against the alternative: rewriting HQ's graph handling later, as part of milestone 3.

Apart from this, version 1 takes nothing from this file. When a version 1 choice would widen one of [the gaps](#the-gaps-between-version-1-and-the-target) at no gain, say so at the time.

## Open questions

- What is the level above Phase called, and is it needed? The owner's word was "Flow", but the first factory's glossary already uses Flow for "a named run of Stages that is used as one unit". With groups in the core, it needs no core support either way.
- Where do packages come from, and how is one trusted? pi warns that a package runs with full system access. A factory package steers unattended agents, so the bar is higher.
- How much of the loader is HQ, and how much is a step run before a run starts?

## Sources

- [pi: packages](https://unpkg.com/@mariozechner/pi-coding-agent@0.73.1/docs/packages.md) and [pi: extensions](https://unpkg.com/@mariozechner/pi-coding-agent@0.73.1/docs/extensions.md), version 0.73.1
- [A deep dive into Pi](https://flaviocopes.com/pi/)
- [Hermes Agent documentation](https://hermes-agent.nousresearch.com/docs)
