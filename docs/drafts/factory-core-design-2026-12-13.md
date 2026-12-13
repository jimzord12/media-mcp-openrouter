# The factory's core, version 1, and The JZ Way on it

Started 13 December 2026, in a design session with the owner (Claude as co-founder).

**Status: paused on 13 December 2026, after sections 0 to 3. Not approved.** The owner chose to use [Mastra](https://mastra.ai)'s workflows as the factory's flow engine instead of designing one, so most of the primitives below are Mastra's now. See [the new direction](factory-mastra-direction-2026-12-13.md). This document stays as a record. Its safety parts (capabilities and container kinds, the owner's controls, the engine interface) may still feed the slim HQ's design.

## 0. Read this first

**What this is.** The design of version 1's core: the small part of the factory that every package needs and no package can change. It also sketches The JZ Way, the owner's own package, built on that core, and tests the core against three consumers on paper.

**Who it is for.**

- The book's writer, who brings the approved result into the book through the brief this session writes last (`docs/drafts/factory-core-book-brief-2026-12-13.md`).
- The agents and the owner who build version 1 from slice 2 on ([the book's chapter 18](jz-factory-book/18-roadmap.md)).
- Later, whoever designs the package system (install, update, trust), which this document leaves for later on purpose.

**Where it comes from.**

| Source | What it gives | Where it is |
|---|---|---|
| The direction record | The owner's decisions of 13 December 2026, and this session's mandate. Wins over the vision note | [factory-direction-2026-12-13.md](factory-direction-2026-12-13.md) |
| The vision note | The core plus packages, copied from pi (the coding-agent harness, not the Raspberry Pi); the three rules for what is core | [factory-modularity-vision-2026-12-13.md](factory-modularity-vision-2026-12-13.md) |
| The book | Version 1's design, decisions D1 to D64. Nothing of it is built | [jz-factory-book/](jz-factory-book/README.md) |
| Factory V0 (the Spike factory) | The factory in `jz-software-factory/`, a spike that tried how a factory feels. "The first factory" is an accepted alias | [jz-software-factory/](../../jz-software-factory/README.md) |
| Agent Exams | A separate design for examining books, protocols, playbooks and agents; an outside package here | Branch `drafts/agent-exams`, `docs/drafts/agent-exams/README.md` |

**What it changes, in one paragraph.** The book's version 1 has one fixed flow (the Playbook), one fixed set of roles (the Company Protocol), and an HQ whose code knows the names Phase, Stage, Milestone, Task, Release Batch, Manager and Team lead. This design moves the line: HQ's code becomes a **core** that knows only Steps, groups, role slots, events and state; the owner's way of working becomes **The JZ Way**, one package of content and a few extensions that the core loads from a folder. What The JZ Way contains does not change: same Phases, Stages, Steps, roles and checks as the book. What waits is the machinery for many packages: install, update, distribution, trust, third-party extensions and matrix runs.

**Effort cap.** Agreed with the owner on 13 December 2026: this session plus at most one follow-up session, and about 3 hours of the owner's time (the review rounds not counted). If the core is not approved within it, version 1 is built as the book has it now.

**Two conventions used throughout.**

- **Reserved.** A field or event is reserved when it is in the contract, so packages can be written against it, but version 1's loader refuses a package that uses it, with a message naming the field. Nothing reserved is ever ignored silently.
- **Decision labels.** Each choice this design makes is labelled C1, C2, ... (C for core). The brief turns the approved ones into the book's next D-numbers. A C-label is a proposal until the owner approves this document.

## 1. The problem and the rule

**The problem.** The book's version 1 writes the owner's way of working into HQ's code. Its states, branches, containers, upgrades and Web App are keyed to Release Batch, Milestone and Task; its Steps name roles directly; its loops and checks are HQ features. That is fine for building two apps. It means every later change of method (a lighter mode, a second protocol, an outside check such as Agent Exams) is an edit to HQ. The vision note's rule calls that a failure:

> Adding, swapping, upgrading or removing a part is a package change: install, configure, remove. If it needs an edit to the core, an edit to another package, or a new design decision, the architecture failed for that part.

Nothing of version 1 is built yet. Drawing the line now costs some design and a loader. Drawing it after version 1 means rewriting HQ (the direction record's "good example" of a roadmap change).

**What earns a place in the core.** Kept from the vision note. A thing is core only if one of these holds:

1. **Fit:** every package needs it to fit with the others.
2. **Guarantee:** it protects something that must hold whatever is installed: safety, the owner's control, the truth of the record.
3. **Reproducibility:** it makes runs reproducible and comparable.

**The test.** The core holds no opinion about how software is made. It runs a flow that writes a book as well as one that builds a web app ([section 6](#6-three-consumers-tested-on-paper) runs exactly that test).

**The core grows by promotion.** A thing moves into the core only when two packages need it and cannot share it any other way, or when a guarantee would break without it. Section 6 records each candidate that the consumer tests raised, and the decision taken on it.

## 2. The three layers

**The problem.** The vision note made Playbook and protocol two resource types the core knows. Then the core would know what a protocol is (roles, separations) and what a Playbook is (Phases, Steps). That is already an opinion: a solo package with one agent has no protocol worth the name, and Agent Exams brings roles of its own that are not the Company Protocol's.

**C1. Three layers, and the core does not know "Playbook" or "protocol".** The owner's lean, taken.

| Layer | Holds | Written as | Version 1's examples |
|---|---|---|---|
| **1. Core primitives** | Steps, groups, actors and role slots, events, state and the event log, capabilities and container kinds, the owner's controls, the engine interface, the manifest and the loader | HQ's code, and a published contract with its own version | — |
| **2. Extensions** | Abilities built on the primitives: they read content, check it at load time, subscribe to events, and may block an action or add a command | Code modules that use only the extension contract ([3.10](#310-extensions-the-contract-for-abilities)) | Named levels (Phase, Stage); roles and protocols; check records (D21); the web-app golden path's deploy wait |
| **3. Content** | What extensions and agents read: a specific flow, a specific protocol, briefs, skills, guides, a golden path | Data files (YAML) and prose (Markdown) | The JZ Way's flow (the Playbook), the Company Protocol, the briefs, the skills, the web app golden path |

**The rules between the layers.**

- **The core never branches on a name from content.** No identifier or string literal in the core's code equals a Step, group, level, role, role slot or unit-of-work name of any package. Content names reach the core only as data.
- **An extension adds abilities only through the extension contract.** It cannot reach into the core's state, start a container or push. It asks the core, and the core's guards apply to it as to anyone.
- **An extension can add a block, never remove one.** The core's own guards run first and cannot be overridden ([3.5](#35-events-and-blocks)).
- **Content is read by an extension or by an agent, never by the core directly,** except the parts of the manifest that use the core's own primitives (a group, a Step, a slot binding).

**Where "Playbook" and "protocol" went.** They are words of The JZ Way:

- **The Playbook** is The JZ Way's top group and everything under it: its Phases, Stages and Steps, their briefs. To the core it is a group like any other.
- **The Company Protocol** is content read by the *roles and protocols* extension, which turns it into the core's slot bindings and adds the protocol's separations as load-time checks.

**Where version 1 keeps its code.** Still one npm package (the book's component 2), so `jzf init` and D52's pins work as planned. Inside it, three folders with a hard line between them:

```text
factory/                     the npm package (component 2)
  core/                      HQ's core: knows only the primitives
  extensions/                bundled extensions: abilities any package may use
    levels/                    named levels (Phase, Stage)
    protocols/                 roles, protocols that bind them to role slots, separations
    check-records/             findings recorded by checks, count closed (D21)
    claude-code/               the engine adapter for Claude Code through Herdr
    pushover/                  owner notifications
  packages/
    the-jz-way/              the owner's package, loaded by the loader from this folder
      factory-package.yaml       its manifest
      flow/                      the Playbook: groups and Steps as data
      briefs/                    one brief per agent Step
      protocol/                  the Company Protocol: roles, bindings, separations
      skills/  guides/           pinned skill copies, golden-path guides
      golden-paths/web-app/      the template, the Provider Notes, its own extension (deploy wait)
  web-app/  cli/             the Web App, `jzf` and `hq`, reading the resolved factory
```

**C2. Bundled extensions are not The JZ Way.** Adapters, notifications and generic abilities (named levels, protocols) are infrastructure any package may use, as pi's built-in tools are. They ship beside the core and use only the extension contract. The JZ Way holds only what is the owner's way of working, as decision 3 of the direction record says. A solo package ([section 6](#6-three-consumers-tested-on-paper)) uses the same bundled extensions without The JZ Way.

**Why three layers and not two.** With two (core plus packages, the vision note's version), each new kind of content becomes a core resource type: Playbook, protocol, golden path, and next an exam suite. With an extension layer, a new kind of content arrives with the extension that reads it, and the core stays the same size. The cost is one more contract (the extension contract) to keep stable. pi has the same three: a small built-in set, extensions, and the skills and prompts they and the agents read.

## 3. The core primitives

Each primitive below has: the problem it solves, its version 1 contract, why it is core (which of the three rules), what stays out of it, and what version 1 builds or reserves. The contracts are given in YAML because the content will be written in YAML; the exact syntax is slice 2's to settle, the meaning is fixed here.

### 3.1 The Step contract

**The problem.** A Step is the smallest unit of the flow and the factory's tick (one commit and push each). HQ has to start it, give its agent the right context, know how it can end, and refuse a finish that does not fit. In the book this lives partly in HQ's code and partly in each brief's prose (D58's outcome values are "in its brief").

**The contract.** A Step is declared as data:

```yaml
step: refereeing                  # its name, unique in its group
actor: agent                      # agent | machine | owner
slot: referee                     # agent Steps: the role slot that does it (3.3)
command: ci.run                   # machine Steps: a command of the core or of an extension
brief: briefs/refereeing.md       # agent Steps: the prompt template its agent gets
resources: [skills/debugging]     # content the context pack adds (skills, guides); opaque to the core
inputs: [contract, tests, code]   # Handover entries it reads (3.6)
outputs: [referee-report]         # Handover entries it produces; finish stages only these (D59)
outcomes: [green, red-implementer, red-tester]   # how it can end; default [done]
records: [finding]                # kinds of record it may add (3.6)
needs: [repo.read, code.run]      # capabilities (3.7)
attended: false                   # true: the owner may sit in its pane (an Interview Round)
ask: ~                            # owner Steps only: the question (3.4)
limits: { attempts: 2 }           # reruns after a crash; time and tokens reserved
```

What the core does with it:

- **Start.** Only on a `ready` instance, by the actor its group allows ([3.2](#32-groups-and-repeating-groups)). The core builds the context pack (D19) from the brief, the resources, the slot's role file and the inputs read from the trusted mirror at a named commit.
- **Finish.** Only with one of the declared `outcomes`, and only when every declared output exists in the commit. The core stages the outputs and the Step's events file (D59), and pushes through the Git keeper.
- **Context.** Nothing reaches the pack that the Step did not declare. This is how a separation such as the blind Tester becomes checkable: the Tester's Steps do not declare the code as an input (section 4).
- **Records.** A Step may add only the record kinds it declares.

**Why core.** Rule 1 (fit): every package's Steps are run by the same machinery, and the outcomes are what groups route on. Rule 3: the declared inputs and outputs make a Step's context and result the same on every run.

**What stays out.** What any Step does; which skills exist; how many skills a Step may name. **C3. "At most one skill per Step" moves from the core to The JZ Way.** It is the first factory's opinion about writing good briefs (a skill graph beside the Steps becomes a second workflow), not a guarantee. The JZ Way keeps it as a load-time check of its own.

**Version 1.** Built: all fields above except `limits.time` and `limits.tokens`, which are reserved (the vision note's milestone 5). `limits.attempts` is D37's "at most 2" reruns, now per Step with that default. The Done when that a machine can test is reduced to two things in version 1: the outcome is declared, and the declared outputs exist. Running other machine checks of a Done when waits (milestone 5); an extension may block a finish meanwhile ([3.5](#35-events-and-blocks)).

### 3.2 Groups and repeating groups

**The problem.** The book's flow has levels (Phase, Stage), units of work that repeat (once per Release Batch, per Milestone, per Task), loops with limits (Refereeing up to 3 red Rounds, reviews up to the Rigor limit), branches that depend on an outcome, and groups that get their own branch and container. In the book each of these is an HQ feature keyed to a name. They have to become one primitive the core runs, whatever the names.

**The contract.** A group holds Steps or other groups:

```yaml
group: refereeing-loop
label: Stage                      # a level name for people and extensions; the core ignores it
repeat:                           # optional: one of the two forms
  until: { step: refereeing, outcome: green }
  limit: 3                        # a number, or a setting: { setting: rigor-rounds }
driver: team-lead                 # the role slot prompted when a child becomes ready (D2, D58)
decider: team-lead                # the role slot that decides when a child fails (the ladder)
isolate: ~                        # optional: its own branch, container, upgrade boundary
accepts: [contract, tests, code]
produces: [green-commit]
nodes:
  - step: refereeing
  - step: refereeing-fixes-code   { when: { refereeing: red-implementer } }
  - step: refereeing-fixes-tests  { when: { refereeing: red-tester } }
anchors: []                       # reserved: named places where another package may insert a group
```

Its parts:

- **Order.** Nodes run in the order listed. A node with `when` runs only if the named earlier node ended with that outcome; otherwise it is `skipped` with the reason "not on this path".
- **Two kinds of repeat.**
  - `forEach: <handover entry>`: one pass for each item of a list an earlier Step produced. Example: one pass per Milestone of the Milestone Map. Each pass is a **unit of work**, with an id taken from the item.
  - `until: { step, outcome }` with a `limit`: passes repeat until the named Step ends with the named outcome. At the limit, the core marks the group `failed` (D58: "HQ, not an agent, marks the Step failed"). A limit can name a setting, so The JZ Way's Rigor answer sets its review limits.
- **Going back.** An outcome may name an earlier node to run again: `reject: { rerun: [task-cutting] }` lists the nodes it may name, and `hq step finish --outcome reject --rerun task-cutting` picks one. The core creates new instances from that node on. **Every way back must sit inside a group with a `limit`; the loader refuses a back edge without one.** So no package can make a loop the core does not count.
- **Driver.** The role slot whose actor is prompted when a child Step becomes ready, and which starts the child's agent (D2: agents decide, HQ executes). The driver's actor stands for the life of the group instance, and the core restores it after a reboot with `hq status --mine` (D37). Machine Steps start without a driver: they are code, and D2 is about agents.
- **Decider.** The role slot that decides when a child is `failed`: retry, a different path, or escalate. Escalating passes the decision to the decider of the enclosing group; at the top, the owner. **The book's failure ladder (Team lead, then Manager, then the owner) is this nesting**, not an HQ rule: the Task group's decider is the Team lead, the Milestone group's the Manager.
- **Isolation.** A group can ask the core for what it needs to run apart:

  ```yaml
  isolate:
    branch: "m/{id}"              # a pattern; {id} is the unit of work's id
    from: parent                  # branched from the enclosing group's branch
    mergeInto: parent             # merged back by a machine Step when the group is done
    container: work               # a container kind (3.7); one container per instance
    upgradeBoundary: true         # a new package version applies only from the next instance (D52)
  ```

  The core creates the branch through the Git keeper, the container, and the worktree, and keys its records to the instance. The names `batch/<name>`, `m/<id>`, "Milestone" and "work container per Milestone" stop being HQ's: they are The JZ Way's patterns.
- **On demand.** A group may be declared `onDemand: { startedBy: [manager] }`: not part of the sequence, started by that slot's actor with `hq start <group> --ref <reason>`. The JZ Way's fix Milestone, its spec change (`hq start architect --change`) and its owner fix request (D56) are such groups.
- **Roll-up.** A group's state is derived from its children's, by the rule of [chapter 12](jz-factory-book/12-states.md) (failed if any child failed undecided, running if any runs, and so on).

**Why core.** Rule 1: every package needs ordering, repetition and branching on outcomes, and they must mean the same thing for each. Rule 2: the loop count and the escalation path are part of the owner's control (no run loops forever unseen) and of the record. Isolation is core because only the core may create branches and containers (safety, [3.7](#37-capabilities-and-container-kinds)).

**What stays out.** The names of levels and units of work; how many levels there are; which groups isolate. The core cannot tell a Phase from a Stage: `label` is for people and for the levels extension.

**Version 1.** Built: order, `when`, both repeats, going back with limits, driver, decider, isolation, on-demand groups, roll-up. Reserved: `anchors` (other packages inserting groups, which needs more than one package; [section 6](#6-three-consumers-tested-on-paper) explains why it is in the contract anyway) and `driver: auto` (HQ starts each agent Step itself: "HQ drives the flow", on [chapter 9](jz-factory-book/09-version-1-scope.md)'s Later list).

### 3.3 Actors and role slots

**The problem.** A Step has to say who does it without naming a role of a particular protocol, or swapping the protocol means editing every Step. And the core has to know enough about that "who" to start it in the right container with the right engine.

**The contract.**

- **Three kinds of actor:** `machine` (code: a command of the core or of an extension), `agent` (an engine session in a container), `owner` (the human).
- **A role slot** is a named place an agent Step or a group's driver or decider leaves open: `referee`, `implementer`, `team-lead`. The flow names slots; it never names roles.
- **A binding** fills each slot with an **actor profile**: what the core needs to start it.

  ```yaml
  bindings:
    referee:
      role: referee                   # the role's name, for people and records
      roleFile: protocol/roles/referee.md   # what goes into every context pack of this slot
      container: work                 # a container kind (3.7)
      engine: { default: true }       # resolved through the engines file (D40)
  ```

  Several slots may bind to one role: `implementer` and `harden-fixer` can both be the Implementer.
- **Who writes the bindings.** A package may write them directly in its manifest. Or an extension may produce them from content: the *roles and protocols* extension reads a protocol and outputs the bindings, plus its separations as checks. The core sees only the bindings.
- **Load-time rule.** Every slot named anywhere in the flow must be bound, and every binding's container kind must allow every capability the slot's Steps declare ([3.7](#37-capabilities-and-container-kinds)). Otherwise the load fails, naming the empty slots (the vision note's "removing the protocol fails at load time").

**Why core.** Rule 1: the core must start the actor of every Step, so it must know what an actor is and how a slot resolves to one. Rule 2: the container kind of each actor decides what it can touch.

**What stays out.** Roles as a concept with permissions and separations, the Company Protocol, the engines chosen. **C4. A package may bind its slots directly; protocols are an ability an extension adds.** A one-agent package needs no protocol (section 6's solo package does exactly this).

**Version 1.** Built in full. The Company Protocol's roles come in through the bundled protocols extension.

### 3.4 Asking the owner

**The problem.** Some Steps need the owner: Brief Approval, a Blocker Decision, a swipe in the Review stack, the demo wait after the walking skeleton (D56). The core has to ask, wait, remind and record the answer, whatever the package. One of the book's own Steps already needs a time-out with a default: Next Batch waits up to 24 hours for Looks good or Something's wrong, then goes ahead (D56).

**The contract.** An `owner` Step, or an agent Step that waits on the owner (`hq step wait owner`), carries an `ask`:

```yaml
ask:
  question: briefs/brief-approval.md   # what the Web App and the notification show
  options: [approve, change]            # become the Step's outcomes
  via: [web-app, pushover]              # channels; extensions provide them
  remind: { after: 12h, then: daily }
  timeout: 24h                          # optional
  default: approve                      # required with timeout: the outcome taken at the time-out
```

The core records the question, each reminder, the answer or the time-out, and who answered. A live sitting (an Interview Round) is an agent Step with `attended: true`: the owner types into the pane, the Stop hook lets each question end the turn, and the watchdog leaves the pane alone ([chapter 12](jz-factory-book/12-states.md#waiting)).

**Why core.** Rule 2: the owner's answers are part of the record, and a question must never be lost whatever is installed.

**What stays out.** Which questions, to whom, in which words; the Review stack's cards and the Web App's views (they render the `ask`).

**Version 1.** Built in full, time-out and default included. **C5. The time-out with a default is core in version 1**, because D56's demo wait already needs it; building it once, generally, costs the same as the special case. The vision note had left it for later ("Notify and wait" on the Later list); that Later item shrinks to the policy of using it elsewhere.

### 3.5 Events and blocks

**The problem.** Version 1 names its events (`step.ready`, `step.started`, `step.finished`, ...), but they are HQ's internal record: no extension can react to them, and nothing announced *before* an action lets an extension stop it. Abilities such as D21's check records ("closed with its count, zero included") or a protocol's separations need a moment to say no.

**The contract.**

- **An event** is a named moment with a stated payload. The names keep the book's (`step.ready`, `step.started`, `step.finished`, `step.waiting`, `step.failed`, `step.skipped`). Every event carries the instance's path (its group instances and their unit-of-work ids), never a level name.
- **A before-event** comes before an action and can be **blocked**: a subscriber returns `{ block: true, reason }`, and the action does not happen. The action is refused with that reason, the same way the core's own guards refuse.

| Before-event | Action it guards | Example of an extension's block |
|---|---|---|
| `step.before_start` | A Step instance starts | The protocols extension: this actor's role may not run this Step |
| `step.before_finish` | A Step instance finishes with an outcome | Check records: a check Step closed without its count of findings |
| `group.before_start` | A group instance starts (and gets its branch and container) | A budget extension, later: the cap is reached |
| `git.before_merge` | A group's branch is merged | A design-book gate, later (Agent Exams as an extension) |
| `owner.before_ask` | A question goes out | Quiet hours, if moved to an extension later |

- **The core's guards first.** The core checks its own rules (the transition fits the state, the safety guarantees, the owner's pause) before any subscriber is called. A subscriber can only add a refusal.
- **Blocks are recorded.** A block is a runtime event with the subscriber's name and reason. A rerun after a crash reads the record; it does not ask the extension again. So a run stays replayable even if an extension's code changed.
- **Plain events** (after an action) are delivered to subscribers in order, after the record is written; they cannot change it.
- **The contract has a version.** Event names and payloads are part of the core's contract version ([3.11](#311-the-manifest-the-loader-and-the-resolved-factory)). Adding an event is a minor change; changing a payload is a major one.

**Why core.** Rule 1: the events are how every extension fits. Rule 2: the order (core guards first, extensions only add refusals, blocks recorded) is what keeps safety and the record true whatever is installed.

**What stays out.** What any extension does with an event.

**Version 1.** Built: the plain events the book already names, and `step.before_start` and `step.before_finish`, which the bundled extensions need (section 4). Subscribers run in HQ's process, one at a time, each with a time limit (a subscriber that times out blocks, with the reason "timed out", so a broken extension stops the action rather than letting it through). Reserved: the other before-events above, until a consumer needs them.

### 3.6 State and the event log

**The problem.** The Web App, the watchdog and a restart after a crash all need one answer to "where is the run?". The book has this (D30, [chapter 12](jz-factory-book/12-states.md)); what changes is that its state may not depend on names from content.

**The contract.** Kept from the book, with the names taken out:

- **Seven states** of a Step instance: pending, ready, running, waiting, done, failed, skipped, with the book's transitions. Groups roll up from their children.
- **Instances, not edits.** A rerun, a repeat pass or a unit of work makes a new instance; nothing is overwritten. An instance is named by its path, for example `delivery/milestone[M2]/task[3]/refereeing-loop#2/refereeing`, built from the content's own names.
- **Events, two kinds (D30).** Work records committed with the Step's work in the product's repository; runtime events in HQ's SQLite. State is what the events add up to.
- **Waiting reasons.** The core owns the ones it can detect: `usage-limit`, `external`, `external (push)`, `owner`, `owner (login)`, `owner (credential)`, `owner (paused)`, `owner (stuck)`. An extension may add a reason under its own name, for example `jz-way:demo`. The demo wait itself is an `ask` with a time-out ([3.4](#34-asking-the-owner)).
- **Handovers.** What a Step or group produces for the next is a list of named entries, each a file or a folder path in the repository at the Step's commit, with a **kind**: `spec`, `milestone-map`, `contract`, `design-book`. Kinds are content's names; the core checks only that a Step's declared inputs are produced by something before it, and that a `forEach` names a list.
- **Records.** A Step may add typed records to its work records (`hq record <kind> ...`), of the kinds it declares. The kinds and their fields are declared by the package or an extension. The JZ Way's finding (`hq finding`, D21) is one kind; a verdict and a decision are others. The core stores and indexes them; it does not interpret them.
- **Stuck.** The core tells the owner when a run stalls without any one Step waiting on the owner: every start refused for a host reason for 15 minutes; no Step finished for 6 hours with no known wait; the top group's decider is the owner and a child failed. Thresholds are settings. Package-specific stalls ("a Release has failed twice in the same batch") are an extension's, through a block or a record.
- **After a crash or reboot.** Kept from the book: rebuild from Git, reconcile with Docker and GitHub, rerun a running Step from its last commit, attempt plus one.

**Why core.** Rules 2 and 3: the truth of the record, and runs that can be replayed and compared.

**What stays out.** What any artifact or record means.

**Version 1.** Built in full; it is the book's slice 2 with names taken out.

### 3.7 Capabilities and container kinds

**The problem.** Unattended agents must stay in their box whatever package is installed. The book draws the box (D44, D47 to D49, [chapter 20](jz-factory-book/20-pi-infrastructure.md)) and puts the safety guarantees in HQ (D64). This primitive keeps that line and lets packages use it without naming The JZ Way's roles.

**The contract.**

- **Capabilities** are named permissions a Step declares in `needs`: `repo.read`, `repo.write` (commit in its worktree), `code.run` (install packages and run the product's code), `net` (the internet), `owner.attach` (an attended pane), `ci.run`, `git.merge`.
- **Container kinds** are the core's, each with the capabilities it can grant. Version 1 has the book's two:

| Kind | Grants | Never |
|---|---|---|
| `control` | `repo.read`, `repo.write`, `net`, `owner.attach` | `code.run`: it never runs product code |
| `work` | `repo.read`, `repo.write`, `code.run`, `net` | — |

- **Neither kind ever has** a push credential, a secret's value, a Docker socket, a path to change CI's workflows, or a way to move `main`. These are **the safety guarantees** (D32, D35, D48, D53, D64), enforced by the core and the Git keeper, not by any package's files.
- **Load-time check.** A Step's `needs` must be a subset of what its slot's container kind grants. A Step needing `code.run` in a slot bound to `control` fails the load.
- **`ci.run` and `git.merge`** are capabilities of machine commands, which run in the core, not in a container.

**Why core.** Rule 2: safety.

**What stays out.** Separations that are quality opinions, such as the blind Tester or the Manager examining its own batch's work: they are the protocol's, through the extension (the vision note's gap 2, settled here). Git branching patterns are content ([3.2](#32-groups-and-repeating-groups)).

**Version 1.** Built: the two kinds, the guarantees, the load-time check. Reserved: granting and refusing capabilities per Step at run time (today a container has all of its kind's capabilities for every Step it runs), and new container kinds. **C6. A package cannot add a container kind.** A new kind is a change to the core, because it is a change to what the safety guarantees cover. Section 6 records the first candidate (Agent Exams' sealed exam container).

### 3.8 The owner's controls

**The problem.** The owner must be able to hold or stop the factory whatever is installed (D50).

**The contract.** Kept from the book, with names taken out: `jzf pause [run]` (new starts wait as `owner (paused)`; `--now` stops running Steps too), `jzf resume`, an optional quiet schedule, and `jzf abandon <group instance | run>` (records the decision, stops its containers, frees its login slots, keeps every branch). The book's `jzf abandon <batch|project>` becomes `abandon` of the Release Batch's group instance or of the run. The core's `main` guard pauses the run when `main` moves any other way (D53).

**Why core.** Rule 2: the owner's control holds whatever is installed. No extension can unpause, and none is asked before a pause.

**What stays out.** How a flow reacts after a resume (its Steps are safe to rerun, as every Step must be).

**Version 1.** Built in full. Reserved: spending caps (the budget-cap guard, D42, on the Later list); they will be a core guard, not an extension, because they protect the owner.

### 3.9 The engine interface

**The problem.** The core must start, prompt, watch and stop agents without knowing whether Claude Code or Codex runs them (D34: Claude Code only in version 1; Codex after).

**The contract.** What the core asks of an engine adapter:

| Call | Does |
|---|---|
| `start(profile, container, pack)` | Starts a session for an actor profile in a container, with its first prompt from the context pack |
| `prompt(session, text)` | Sends a prompt to an idle session (a wake, an event delivered to a waiting agent) |
| `status(session)` | `busy`, `idle`, `limit (until)`, `login-expired` or `exited` |
| `stop(session)` | Ends the session |

Login slots stay core (D49, D51, D54): the adapter gets a mounted credential, never chooses one.

**Why core.** Rule 1 (every agent Step goes through it) and rule 2 (the credentials and the usage-limit wake, D17).

**What stays out.** Claude Code, Herdr, Codex: adapters are bundled extensions.

**Version 1.** Built, with one adapter (Claude Code through Herdr) as a bundled extension.

### 3.10 Extensions: the contract for abilities

**The problem.** Layer 2 needs a contract of its own, small enough to keep stable.

**The contract.** An extension is a code module that declares what it does, and may:

- **Read content** and declare what it accepts: a schema for its own files (a protocol, a levels list).
- **Check at load time:** given the package's flow and its own content, return errors and warnings. Example: the protocols extension fails the load if a Tester slot's Step declares the code as an input.
- **Produce core data at load time:** slot bindings, record kinds, waiting reasons, settings. The loader adds them to the resolved factory ([3.11](#311-the-manifest-the-loader-and-the-resolved-factory)).
- **Subscribe to events,** and block before-events ([3.5](#35-events-and-blocks)).
- **Provide machine commands** that machine Steps name (`vercel.wait-deploy`), and **`hq` or `jzf` subcommands** (`hq finding`). The core routes them and checks the caller's capabilities; the command runs in HQ's process, on the trusted side.
- **Provide an engine adapter or a notification channel.**
- **Keep its own data** in a folder the core gives it, outside every container's mounts.

It may not: start or stop containers, push, merge, read secrets, change state, or call another extension directly. Everything goes through the core.

**Why core.** Rule 1: it is how every ability fits.

**What stays out.** Any particular extension.

**Version 1.** Built, for first-party extensions only: the bundled ones and The JZ Way's own. They run in HQ's process and are trusted as HQ's code is. **Third-party extensions, sandboxing extensions, and trust wait** for the package system (the direction record's table).

### 3.11 The manifest, the loader and the resolved factory

**The problem.** The core has to read a package, check that it fits before a run starts rather than fail in the middle, and give every later part (HQ, the Web App, the context packs) one view of the factory in force.

**The contract.**

- **The manifest** is `factory-package.yaml` at the package's root:

  ```yaml
  name: the-jz-way
  version: 1.0.0
  core: "^1"                       # the core contract version it is written for
  entry: flow/playbook.yaml        # its top group
  uses: [levels, protocols, check-records]   # extensions it needs, with version ranges
  extensions: [golden-paths/web-app/extension]   # its own extensions
  bindings: ~                      # slot bindings written directly, or produced by an extension
  settings:                        # settings it reads, with their schema and defaults
    rigor-rounds: { type: int, from: init.rigor, default: 2 }
  ```

- **The loader** reads the manifest and everything it names, then checks: the core contract version fits; every extension it uses is present at a fitting version; every slot is bound; every container kind grants its Steps' needs; every input is produced before it is read; every outcome is routed or ends the group; every back edge is inside a limit; no reserved field is used. Then it runs each extension's own checks. Any failure stops the load, naming the file and the field.
- **The resolved factory** is the loader's output: one JSON document with every group, Step, binding, record kind, setting and the resolved versions. HQ, `hq`, `jzf` and the Web App read only this, never the package's files. Context packs are built from it (D19), so an agent reads no more than in the book's version 1.
- **When the loader runs.** In HQ, at `jzf init` and `jzf upgrade`. The resolved factory is stored per pin set (D52's batch pins), so a running batch keeps the one it started with, and a new one applies at the next upgrade boundary (an `isolate.upgradeBoundary` group). This answers the vision note's open question: the loader is HQ's, not a Step.
- **The core contract has its own version,** semantic: the Step contract, the group contract, the event names and payloads, the extension contract and the manifest format. The JZ Way names the range it was written for.

**Why core.** Rule 1: fitting packages together. Rule 3: one resolved factory per pin set makes a run reproducible.

**What stays out.** Where a package comes from and how it is trusted.

**Version 1.** Built: the manifest, the loader with all its checks, the resolved factory per pin set. One package (The JZ Way), loaded from its folder inside the factory's npm package, plus the bundled extensions. Waits: settings layering (global and project), install, remove, update, lockfiles beyond D52's pins, distribution, trust.

**The rename test (the vision note's milestone 3, now a version 1 check).** Rename every Step, group, level, unit of work, role and slot in The JZ Way's files: the resolved factory is the same apart from the names, and no code changed. No identifier or string literal in the core's code equals one of those names. One Golden Example run finishes on the renamed package.

### 3.12 What is not in the core, and where it went

| The book's version 1 has, in HQ | Where it goes | Why |
|---|---|---|
| Phase, Stage as fixed levels | `label` on groups; the levels extension checks The JZ Way's nesting | Names are content |
| Release Batch, Milestone, Task as HQ's units | `forEach` groups with `isolate`, in The JZ Way's flow | Repetition and isolation are core; the names are not |
| Branches `plan`, `batch/<name>`, `m/<id>` | Patterns in The JZ Way's `isolate` | Git branching is an opinion; pushing is the core's |
| Each Step's outcome values, in its brief (D58) | `outcomes` in the Step contract, as data | The core routes on them |
| The failure ladder | `decider` on each group, escalating outward | It falls out of the nesting |
| The loop limits and the Rigor Round limit | `repeat.limit`, a number or a setting | The core counts; the content sets the number |
| Roles, and which container each runs in | The Company Protocol, through the protocols extension, into bindings | Roles are a protocol's |
| The blind Tester, the Manager examining | The protocol's separations, as load-time checks | Quality opinions, not safety |
| Findings recorded with their count (D21) | A record kind and a `step.before_finish` block, in the check-records extension | The owner's way of measuring checks |
| "At most one skill per Step" | A load-time check of The JZ Way (C3) | An opinion about briefs |
| `hq start milestone M2`, `hq next` | `hq start <group> <id>`; Next Batch is a Step of The JZ Way | CLI verbs are generic; names come from the resolved factory |
| The Vercel deploy wait | A machine command of the web-app golden path's own extension | It belongs to one golden path |
| The safety guarantees, the owner's controls, the states, the event log, login slots | Stay in the core | Rule 2 |
