# Factory domain model, Round 2: bounded contexts and the context map

Written on 11 December 2026 by the Factory domain model session, at the consolidation session's request.
It builds on [Round 1](01-work-and-flow-language.md) as [its review](01-review.md) settled it.
It uses the owner's decision C6: **component** names a thing that exists and runs (chapter 2, "The components"); **entity** keeps DDD's meaning, a thing with a lasting identity.
It adds no design. Where the book does not decide, it says so and gives options (findings of kind c).

The diagram: [02-context-map.d2](02-context-map.d2).

## Contents

1. [The idea in plain words](#1-the-idea-in-plain-words)
2. [The contexts at a glance](#2-the-contexts-at-a-glance)
3. [Each context](#3-each-context)
4. [The context map: what crosses each border](#4-the-context-map-what-crosses-each-border)
5. [Words that change meaning at a border](#5-words-that-change-meaning-at-a-border)
6. [The findings](#6-the-findings)
7. [DDD notes](#7-ddd-notes)
8. [Questions this round could not settle](#8-questions-this-round-could-not-settle)

## 1. The idea in plain words

**The problem.** One word can mean two things in two parts of the factory. "Milestone" is a slice of a Release Batch on the Factory Floor, and a Backlog.md item in the Shipyard. "Step" is a Playbook definition, and also one of the bootstrap's four steps. If one model tried to hold every meaning, every rule would need an "it depends".

**A bounded context** is an area inside which each word has one meaning and one model owns the rules. At its border, words are translated, and what crosses is named exactly: a request, an event, a file, a branch.

**A context is not a component.** A component is a thing that runs (Factory HQ, the Git keeper). A context is a boundary of meaning. One component can host several contexts: Factory HQ holds the Run's state machine, the Runtime's Docker control, part of Code custody (the `main` guard, merges) and the Owner's desk API. Keeping the contexts apart inside HQ is what lets each part of HQ be explained, tested and changed alone.

**The book already draws the biggest border.** Its two worlds (D46), the 🏭 Factory Floor and the 🏗️ Shipyard, are two contexts: the same words, different meanings, and almost nothing shared.

## 2. The contexts at a glance

Each candidate from the brief was tested: does a word mean something different inside it, and does one model own its rules? Seven passed, one was found that was not on the list, and the outside services form an eighth group.

| # | Context | Purpose, one line | Kind (see §7) | Candidate from the brief? |
|---|---|---|---|---|
| K1 | **The Run** | Where the work is and what happens next: work items, Step instances, Outcomes, states, loops | Core | Yes ("work and flow"), without the Playbook's files |
| K2 | **Product definition** | What the product is: the Product Brief, the spec, its criteria, the Milestone Map's content | Core | **No: found this round** |
| K3 | **The Runtime** | What the machine is doing: containers, Herdr, panes, login slots, admission, health | Supporting | Yes |
| K4 | **Code custody** | Where the code is, and who may move it: mirror, bundles, pushes, branches, merges, the `main` guard | Supporting | Yes |
| K5 | **The Owner's desk** | Everything the owner sees and touches: the Web App, `jzf`, Pushover, Needs you, cards, controls | Supporting | Yes |
| K6 | **Know-how** | How work is to be done: the Playbook, the Company Protocol, skills, golden-path guides, pins | Supporting | Yes |
| K7 | **The Shipyard** | How the factory itself is built: slices, spikes, Backlog.md, the Pirates protocol | A separate domain | Yes |
| K8 | **Outside services** | GitHub and CI, Vercel and Neon, Doppler, Pushover, Tailscale, the dead-man check, the Claude plan | Generic (not ours) | Not a candidate; named so its borders can be drawn |

Not a context of the factory: **the product's own domain** (Finish Line's repositories and users). The factory builds it, but never models it; the spec (K2) describes it in words.

## 3. Each context

For each: its purpose; the words it owns with their meaning there; the components that live in it (chapter 2); its main entities and, only where it helps, an aggregate.

### K1. The Run (core)

**Purpose.** To know, at any moment, where each piece of work is and what may happen next, and to guard every move. This is Round 1's model.

**Words it owns.**

| Word | Its meaning here |
|---|---|
| Project, Release Batch, Milestone, Task | The work tree's items, each with an identity (Round 1, cards 1 to 6) |
| Step instance | One Step done once on one work item; identity: the Step, the work item, the Round (01-review, B6) |
| Attempt | A counter on a Step instance, raised when the machine failed it |
| Outcome | How a Step instance ended: `green`, `red-tester`, `approve`, `reject <step>`… |
| State | pending, ready, running, waiting (with a reason), done, failed, skipped |
| Round, loop, Round limit | One pass, the run of passes, the cap HQ counts |
| Ladder, stuck | What follows a failed loop; a run with no decision left |
| Escalation, Open Findings Decision, decision | Who decides what, recorded as work records |
| Run | Everything one Project does, from Init to finished (01-review, A4) |
| Start (of a Step) | `hq step start`: a ready Step instance becomes running |

**Components that live in it.** Factory HQ's state machine (it derives the next Step instance, counts loops, guards transitions); HQ's database (the work-record cache and Step states); `hq`'s Step verbs; the roles in their part as deciders (the Manager, the Team lead).

**Entities.** Project (its name), Release Batch (its name), Milestone (`M2`, `m/2`), Task (its number in its Milestone), Step instance.

**Aggregate, where it helps.** An *aggregate* is a cluster of entities changed together, with one *root* that guards its rules; outside code changes the cluster only through the root.

- **Step instance** is the clear one: every state change goes through it, and it guards its own rules (`step start` only when ready; `step finish` only when running, with an allowed Outcome, on the branch its Tab holds).
- **Rules that span instances** (the Round limit of a loop, "Tasks one after another", "one Milestone at a time") are checked by HQ across the instances of one work item. Whether the work item (the Milestone) is the root that guards them is a Round 3 question; the book does not need it to be clear.

### K2. Product definition (core, found this round)

**Purpose.** To say what the product is and when it is right, in the owner's terms and then the engineers'.

**Why it is a context of its own.** Its rules are owned by agents and their reviewers, never by HQ: the Spec Readiness checklist, the map rules (every spec section in a Milestone, size limits), the Task rules. HQ moves these documents, versions them and gates on their approval, but never reads their meaning. Its words mean things no other context needs.

**Words it owns.**

| Word | Its meaning here |
|---|---|
| Feature, Out section | What the product does; what it explicitly does not (with "needs provider slot X") |
| Acceptance criterion | One testable statement the product must meet; each has a proof |
| Spec Readiness checklist | The items the interview must answer before work starts |
| Owner Setup List | What only the owner can do, item by item |
| Product Question | A product choice met mid-run, answered by a default |
| Milestone Map (its content) | Which spec sections each Milestone delivers, in order |
| Proof Walk | One walk through the real feature per criterion |
| Brief | The **Product Brief** only (see §5: other meanings live elsewhere) |

**Components that live in it.** Files in the product repository (`product-brief.md`, the spec, the map); the roles that write and judge them (Interviewer, Architect, Reviewers, the Manager's Spec and Map Examinations).

**Entities.** The Product Brief and the Approved Spec (one each per Project, each versioned by Git), each acceptance criterion (it must be named so that a proof can point at it).

### K3. The Runtime (supporting)

**Purpose.** To keep the right agents alive in the right boxes, within the Pi's limits, and to say what the machine is doing.

**Words it owns.**

| Word | Its meaning here |
|---|---|
| Container (control, work) | A Docker box from the pinned worker image: `<project>-control`, `<project>-m<id>` |
| Herdr Tab, Pane | Herdr's layout inside one container: a Tab per Phase, batch or Milestone; a Pane per agent |
| Agent | A model running in a pane through Claude Code. Not a role: a role is what it is told to be |
| Login slot, headless token | Where the Claude login lives; two slots for the Pi |
| Admission, caps | HQ's check before a start: caps, a free slot, disk, memory limits in force |
| Start (of an agent or container) | `hq start milestone|engineer|reviewer|architect`: a container or a pane appears |
| Health: silent, slow | Flags on a running agent, not states |
| Usage window | The Claude plan's limit, seen on a pane's screen |
| Runtime event | What the machine did, in HQ's SQLite for 30 days |
| Restore | After a reboot, HQ recreates open containers and prompts standing roles |

**Components that live in it.** Factory HQ's Docker control and watchdog; the worker image; the control and work containers; Herdr; Claude Code; the login slots; the mailbox as a transport.

**Entities.** Container (its name), pane (the pane ID HQ writes into its environment), login slot (two, fixed).

**Aggregate, where it helps.** The **container**: its Herdr, its panes, its mailbox and its slot mount live and die together, and its rules (one slot per live container, memory limits, one heavy command at a time) are its own. "One active project" and "one Milestone at a time" are admission policies across containers.

### K4. Code custody (supporting)

**Purpose.** To move code in and out of the boxes without any agent ever holding a credential, and to keep `main` where the records say.

**Words it owns.**

| Word | Its meaning here |
|---|---|
| Mirror | The keeper's bare copy of a product repository, read-only `origin` in every container |
| Bundle | One file with a Step's commits, written by `hq step finish` into the mailbox |
| Push | The keeper sends one exact commit, fast-forward only, never to `main` |
| Sync | `hq sync`: the keeper fetches GitHub into the mirror |
| Branch | `main`, `plan`, `batch/<name>`, `m/<id>`, `records` |
| Worktree | One per Tab and branch inside a container (D59) |
| Merge | Only through HQ's `hq pr merge` (Plan Merge, Merge and Cleanup, Merge and Tag) |
| `main` guard | HQ's check after each push or merge that `main` is where its records say |
| Records (the commit) | The `.factory/` files the keeper commits itself: Milestone Records, pins, the Release Report |

**Components that live in it.** The Git keeper and its mirrors; the product repository; GitHub as the remote; HQ's merge and guard.

**Entities.** The product repository, each branch (its name). A commit is not an entity but a **value object** (DDD: a thing defined only by its values): its ID *is* its content, so two equal commits are the same commit.

**Aggregate, where it helps.** The **mirror** of one repository: every push and fetch for that project passes through it, and it guards fast-forward only, no push to `main`, no workflow change (by the token's missing permission, D48).

### K5. The Owner's desk (supporting)

**Purpose.** To show the owner, in seconds, whether they are needed, and to take their few answers and controls back to the factory.

**Words it owns.**

| Word | Its meaning here |
|---|---|
| Pulse, Needs you, Run map | The Web App's three views |
| Blocker (on the desk) | A card in Needs you with structured options and a ⭐, and a Pushover that repeats |
| Review stack, card, Card Group, swipe | Things to see but not answer now; right accepts, left rejects |
| Since you last looked | The card HQ builds from its records for a returning owner |
| Owner fix request | **Something's wrong**, with a text box; or **Looks good** |
| Pause, resume, abandon, quiet schedule | The owner's controls |
| Owner touch | Any owner action, timed, for the measurement record |
| Notice ("needs you", "it's live") | The two kinds of Pushover |
| Repair (in a notice) | The exact command that fixes a condition, written by HQ alone |
| Owner input | What the owner wrote, held in HQ's SQLite until an agent consumes it |

**Components that live in it.** The Web App; `jzf` and the host socket; HQ's API and WebSocket; Pushover (as a channel); Tailscale Serve's identity header.

**Entities.** The owner (one, identified by the Linux user on the socket and the Tailscale login on the web); each Blocker; each card; each owner fix request.

### K6. Know-how (supporting)

**Purpose.** To hold, versioned, what every role must know to do a Step well, and to hand each agent exactly that.

**Words it owns.**

| Word | Its meaning here |
|---|---|
| Company Protocol | The roles, what each may do, the separations (`protocols/company/`) |
| Playbook | Phases, Stages, Steps as definitions; their roles, inputs, outputs, Outcomes and next Steps (`playbooks/default/`) |
| Step (the definition) | A node of the Playbook's graph |
| Role file | One role's standing instructions |
| Skill | How to do one kind of work well (`SKILL.md`); at most one per Step |
| Golden path, project template, provider slot, Provider Notes | The one proven stack and what is known about each provider |
| Context pack | What `hq step start` returns: role file, Step instructions, one skill, guides, project inputs |
| Pins | The factory package version, image digest and Claude Code version a batch runs with |
| Brief (of a Step) | The Step's instructions in the Playbook, including its allowed Outcomes |

**Components that live in it.** The factory package (npm), its folders (`protocols/company/`, `playbooks/default/`, `golden-paths/next-hono/`, the skills); HQ's pack assembly.

**Entities.** Each pinned version of the package; within it, each Step definition and role file (by name). A pin set is a value object.

### K7. The Shipyard (a separate domain)

**Purpose.** To build and maintain the factory itself, the traditional way, with structure (D36).

**Words it owns, many of them the Floor's words with other meanings.**

| Word | Its meaning here |
|---|---|
| Milestone, Task | Backlog.md items in the factory's own repository |
| Slice | One step of the build roadmap, 0 to 9, each ending with a demo |
| Spike, gate | A bounded experiment; one that must pass before a slice runs agents unattended |
| Step (bootstrap) | One of the four bootstrap steps (ch. 19), not a Playbook Step |
| Round (design review) | One review of the book, R3, R4…, not a loop pass |
| First Mate, Captain, Program | The Pirates protocol's roles and its unit of bigger work |
| Weekly allowance (WA) | A week of the plan's usage, the unit of a slice's budget |
| Story entry, Golden Example | A few lines per finished piece of the build; the hidden reference app |

**Components that live in it.** The factory's repository, its Backlog.md, the Claude Code Action review (D55), the owner's own sessions.

**Entities.** Each slice, spike, Backlog.md task, Program.

### K8. Outside services (generic)

Not modelled by the factory: it **conforms** to their models (see §7) and reaches them only through HQ or the Git keeper, with scoped tokens.

| Service | What the factory uses of its model |
|---|---|
| GitHub | Repositories, pull requests, Actions runs (a CI result is observed, never claimed), issues in the factory's repository |
| Vercel and Neon | Deploys of `main`, deploy logs, a product's secrets by name |
| Doppler | The factory's own secrets, read by HQ only |
| Pushover | Push notices to the owner's phone |
| Tailscale | The private network, and Serve's identity header |
| The dead-man check | A ping every 5 minutes; it alerts after 30 minutes of silence |
| The Claude plan | Logins, the usage window, transcripts HQ reads for token counts |

## 4. The context map: what crosses each border

The diagram [02-context-map.d2](02-context-map.d2) draws this section. Each row is one border, read "from → to". The pattern column names a DDD relationship, explained in §7.
Request and event names are as the book writes them today; chapter 6 says their final names come in slice 2.

### 4.1 The Run and the Runtime (K1 ↔ K3)

| From → to | What crosses | Pattern |
|---|---|---|
| Run → Runtime | `hq start milestone <id>`, `hq start engineer <role> --task <n>`, `hq start reviewer`, `hq start architect --change <ref>`, `hq stop`: a decision to start or stop becomes a container or a pane, after admission | Customer/supplier: the Run asks, the Runtime serves within its rules |
| Run → Runtime | `hq wait --for <event>` registers interest; when the event is recorded (`step.ready`, `escalation`, `owner-request`, `setup.verified`, a Blocker answered, a Milestone merged), HQ prompts the waiting pane through Herdr | Same |
| Runtime → Run | A crash, reboot or out-of-memory kill (Docker's event stream) becomes a new attempt of the running Step instance, or `failed (resource)` at the second kill | Anticorruption layer inside HQ: machine signals are translated into the Run's words |
| Runtime → Run | The plan's limit screen (seen through Herdr) becomes `step.waiting` with reason `usage-limit` and its reset time; the reset becomes `step.resumed` and a prompt | Same |
| Runtime → Run | Herdr's idle with no `step finish` becomes the health flag *silent*; a long run becomes *slow*. Flags, never states | Same |
| Runtime → Run | A pane's ID in every request, so HQ accepts a `finish` or a verdict only for the Step instance it assigned to that pane | Same (see finding C3) |
| Run → Runtime | After a restart: open containers recreated, standing roles prompted to run `hq status --mine`, which returns their resume pack | Customer/supplier |

### 4.2 The Run and Code custody (K1 ↔ K4)

| From → to | What crosses | Pattern |
|---|---|---|
| Run → Custody | `hq step finish --outcome <value>`: the Step's commit, as a bundle in `/exchange/out`; HQ names the exact commit and the branch the Tab holds | Customer/supplier |
| Custody → Run | The push's result: done (the Step instance becomes done); "rebase needed" (stays running); `waiting: external (push)` while GitHub is unreachable; `failed (workflow change)` | Same |
| Run → Custody | `hq sync` (the keeper fetches into the mirror); `hq pr open`, `hq pr merge` (Plan Merge `plan → main`, Merge and Cleanup `m/<id> → batch/<name>`, Merge and Tag `batch/<name> → main`) | Same |
| Run → Custody | Machine Steps' records for the keeper to commit under `.factory/`: Milestone Records onto `batch/<name>`, a batch's pins when its branch is created, the Release Report onto the next batch's branch or a `records` branch | Same |
| Custody → Run | The work records, read back from Git when HQ starts (the cache rebuild) | Published language: the work-record format in `.factory/events/<step-instance>.jsonl` |
| Custody → Run | `main` moved another way: the project becomes `waiting: owner (paused)`, with a notice | Same as row 1 |

### 4.3 Know-how into the Run (K6 → K1, K6 → agents)

| From → to | What crosses | Pattern |
|---|---|---|
| Know-how → Run | The Playbook graph of the batch's pinned version: each Step's role, inputs, outputs, allowed Outcomes and next Steps; the Round limit from the Rigor answer | Customer/supplier, with the Run as a conformist on the graph's shape |
| Know-how → agent | The context pack on `hq step start`: role file, Step instructions, at most one skill, golden-path guides, and the project inputs HQ reads from the mirror at the commit it names (`git cat-file`) | Open host service: one way in for every engine |
| Run → Know-how | The pins a batch runs with, committed when its branch is created; `jzf upgrade` applies a new version from the next Milestone boundary | Same |

### 4.4 Product definition and the Run (K2 ↔ K1)

| From → to | What crosses | Pattern |
|---|---|---|
| Product → Run | Brief Approval (`jzf brief approve`, or **Approve brief**): HQ starts the Architect and the first Manager | Published language: the approved files |
| Product → Run | The Approved Spec and the Milestone Map, merged into `main` at Plan Merge; from them, the Release Batches and Milestones the Run starts (`hq start milestone`, `hq next`) | Same (see finding C1: how HQ learns them is not decided) |
| Product → Run | Task Cutting's cut: the Tasks a Milestone's Build runs on | Same (finding C1) |
| Run → Product | `hq start architect --change <ref>`: a spec change from the ladder or an owner fix request | Customer/supplier |
| Product → Desk | `hq default` (a Product Question's default), `hq blocker` (structured options, ⭐) | Published language: the request schemas |

### 4.5 The Owner's desk and the rest (K5 ↔ K1, K3, K8)

| From → to | What crosses | Pattern |
|---|---|---|
| Run → Desk | The roll-up state (Pulse), Step instances with state, time, tokens, commit and findings (Run map), the decision log and costs (`jzf report`) | Open host service: HQ's API and WebSocket |
| Desk → Run | A Blocker answer (owner input; the Manager commits it as a decision on its next Step); a changed Product Question default and demo comments (notes only); **Something's wrong** (`owner-request`); **Looks good**; **Done, verify** / `jzf setup verify` (a pass records `setup.verified`) | Same |
| Desk → Run and Runtime | `jzf pause` / `resume` / `abandon`, and the quiet schedule: refused starts, `waiting: owner (paused)`, the usage-limit wake on resume | Same |
| Run → Desk | `hq card` (Review-stack cards, Card Groups), swipe results back | Same |
| Runtime → Desk | Conditions only the owner can fix: `waiting: owner (login)`, `(credential)`, `ci-limit`, with HQ's exact repair line | Same |
| Desk → Runtime | The owner attaches: `docker exec -it <container> herdr` over SSH, for the interview or an emergency | (A direct door, outside HQ's API) |
| Desk → Outside | Pushover notices; Tailscale Serve's `Tailscale-User-Login` header, checked by HQ | Conformist |

### 4.6 The Floor and the Shipyard (K1–K6 ↔ K7)

| From → to | What crosses | Pattern |
|---|---|---|
| Floor → Shipyard | A Friction Report (`hq friction`) → Friction Triage → `hq card` → a swipe right → HQ files a GitHub issue in the factory's repository, in general terms, no product details | Anticorruption layer: `hq issue search` returns only issue numbers, never their text |
| Shipyard → Floor | A new factory package version (Playbook, protocol, skills, guides, HQ, CLIs, Web App) → `jzf upgrade` → pins at the next Milestone boundary; template workflow changes only through template updates (D48) | Customer/supplier, the Floor downstream |
| Both | Nothing else: each keeps its own Milestones, Tasks, Steps and Rounds | Separate ways |

### 4.7 The factory and outside services (K3, K4, K5 → K8)

| From → to | What crosses | Pattern |
|---|---|---|
| Custody → GitHub | Fetch, push (fast-forward only), pull requests, merges | Conformist |
| Run → GitHub | `hq ci run`, `hq ci wait`: an Actions run on an exact commit, its result observed | Conformist; agents cannot change the workflows (D48) |
| Run → Vercel | `hq deploy wait` (deploy and logs), `hq secret check <name>` (a secret exists by name) | Conformist |
| HQ → Doppler | The factory's tokens, read by HQ only, cached | Conformist |
| HQ → dead-man check | A ping every 5 minutes | Conformist |
| Runtime → Claude plan | Logins in the slots; the transcript HQ reads at finish for the tokens of `step.finished` | Anticorruption layer (see finding B1) |

### 4.8 What every border shares

- **A shared kernel:** `jzf` and `hq` are two entry points over one shared library and its types (D63). Both sides own it together; a change to it is a change to both.
- **One published language for the work:** the work-record events (`step.started`, `step.finished`, `step.failed`, `step.skipped`, findings, decisions) and the mailbox's request schemas. The Run writes them, Code custody carries them, the Owner's desk reads them through HQ, and the Shipyard's benchmark reads the measurement records.

## 5. Words that change meaning at a border

| Word | Meanings, by context | Where it bites |
|---|---|---|
| **Start** | Run: a Step instance becomes running (`hq step start`). Runtime: a container or a pane appears (`hq start …`). Run: the Start Check machine Step. Also "HQ starts no agent on its own" (it executes every start) | A2 |
| **Brief** | Product definition: the Product Brief. Know-how: a Step's brief (its instructions and Outcomes). Know-how: "the pack is the brief" (ch. 14). First factory: the Brief Stage and a role's brief | A3 |
| **Milestone, Task** | Floor (K1): work items with branches and Team leads. Shipyard (K7): Backlog.md items | Separate ways; the banner per chapter already marks it |
| **Step** | Know-how: a Playbook definition. Run: shorthand for a Step instance. Shipyard: one of the bootstrap's four steps | A1 |
| **Round** | Run: one pass of a loop. Product definition: an Interview Round (one topic). Shipyard: a design review (R3, R4) | Round 1, A7 |
| **Records** | Run: work records (events). Custody: the Records machine Step and what the keeper commits. Custody: the `records` branch. Runtime: "runtime records" in the consolidation brief, for runtime events | A4 |
| **Card** | Desk: a Review-stack card; the Since you last looked card; the Blocker card in the mockup | A5 |
| **Agent, role** | Runtime: an agent is a model in a pane. Run and Know-how: a role is what it is told to be. HQ knows the container and the pane, never the role (ch. 6) | C3 |
| **Repair** | Desk: the exact command in a notice. First factory: a Stage that changed the factory's files (retired) | Round 1, A11 |
| **Waiting** | Run: a Step state with a reason. Desk: "the Interviewer is waiting" (a notice about an agent) | Consistent enough; no finding |

## 6. The findings

Kinds as in Round 1: **(a) wording**, **(b) contradiction**, **(c) gap** (options, no decision).
Counts: 6 (a), 2 (b), 4 (c). Already on the consolidation session's list and not repeated: G1 (`hq secret check` by Setup Verify), G2 (who commits Brief Approval, `setup.verified`, and machine and owner Steps' records), G3 (`hq ci run` by HQ).

### (a) Wording

- **A1. "Step" crosses three contexts.** Know-how's definition, the Run's instance, and the Shipyard's bootstrap steps (ch. 19: "Four steps, in order"; the glossary's Slice: "one step of the build roadmap"). Lowercase helps; the book could say "bootstrap stage" or "phase" there, or keep "step" and add one line.
- **A2. "Start" has three meanings,** plus a Step name: `hq step start` (Run), `hq start milestone|engineer|reviewer|architect` (Runtime), the container's own start, and the Start Check. "HQ starts no agent on its own" (ch. 3) and "every start goes through HQ" (ch. 4) are both true only once the reader knows which start is meant.
- **A3. "Brief" has four meanings.** The Product Brief; a Step's brief in the Playbook (ch. 12: "each Step's allowed values are in its Playbook brief"); the context pack ("the pack is the brief", ch. 14); and the first factory's Brief Stage. A glossary line per meaning, or "Step instructions" for the second, would do.
- **A4. "Records" has four meanings.** Work records; the Records machine Step; the keeper's record-only commits; the `records` branch. The consolidation brief's "runtime record" adds a fifth for runtime events.
- **A5. Chapter 14 says "four layers of know-how"; its table has five** (Company Protocol, Playbook, Skills, Golden-path guides, Project context). The teaching pilot's 2.8 table drops Skills, though the context pack carries one skill.
- **A6. The pilot's example Outcome is a state.** Teaching 2.5.6: `hq step finish --outcome done`. `done` is a state (Round 1, card 23); Code Writing's Outcome values are not listed anywhere. Either Steps with one ending need a named Outcome, or the example should use one from ch. 12.

### (b) Contradictions

- **B1. What HQ learns at finish cannot be in the commit made before it.** Chapter 5 and 12 say `step.finished`, "with its commit, tokens and cost", and `step.started` (held in HQ's SQLite until then) are committed in the Step's own finish commit. But the commit and its bundle are made inside the container by `hq step finish`, *before* HQ acts; and chapter 6 says HQ reads the tokens from the engine's transcript "through `docker exec` when the Step finishes, not by `hq`". So either the container writes the tokens and `step.started` (and then they are claimed, not observed), or HQ adds them after the commit (and then they are not in it). The same question holds for records sent to HQ mid-Step (`hq finding`, `hq default`, `hq friction`, `hq blocker`): are they in the finish commit, or only in HQ's SQLite? Close to G2, but about agent Steps.
- **B2. Who writes work records.** Chapter 5's table: work records are written by "the agent, through `hq`". Chapter 8: at Brief Approval, "HQ records it as … a work record". Chapter 16's Setup Verify records `setup.verified`. These are HQ's, with no agent. This is G2's question seen from the other side: the published language's rule on who may write it is broken by the book's own examples.

### (c) Gaps

- **C1. How HQ learns the work tree.** HQ must know the planned Release Batches (`hq next` "starts the next planned batch's Manager"; the project is finished "when Next Batch finds no planned batch"), the Milestones and their order (`hq start milestone M2` is checked for "dependencies met"), and the Tasks (the Run map shows them; `--task 3`). Their content lives in Product definition's documents, which HQ never reads for meaning.
  - Option A, HQ reads a structured part of the Milestone Map (and of Task Cutting's output): one source of truth; HQ is coupled to a document format, which Know-how would then define.
  - Option B, roles declare work items through `hq` requests (for example the Manager registers the batches at Plan Merge, the Team lead the Tasks at Task Cutting), as work records: HQ stays ignorant of documents; new requests in the interface catalogue; the map and the records can drift.
  - Option C, HQ learns items only when they start (`hq start milestone M2` creates M2): nothing new; but "no planned batch" and the Run map's future items cannot be known.
  - Slice 2 (request and event formats) is where this lands.
- **C2. Where the friction inbox lives.** Chapter 11 draws it "in the run's records"; `hq friction` "records one friction finding"; the factory's issues must carry no product details. Not said: is a Friction Report a work record in the product repository (`.factory/`), a runtime event in HQ's SQLite (lost on a dead card, deleted after 30 days, though triage is only at the end of each Release), or both?
  - Option A, a work record: survives; sits in a private product repository, so triage must strip product details before the card.
  - Option B, in HQ's SQLite only: simplest; at risk for a long batch (30-day deletion, card loss).
  - Option C, both: HQ's copy for triage, Git's for durability.
- **C3. How a pane is bound to a role and a Step instance.** Chapter 6: HQ "accepts a verdict or a `finish` only for the Step instance it assigned to that pane"; HQ knows the container and the pane, not the role. But an agent asks for its Step itself (`hq step start`), and standing roles (Manager, Team lead) start many. When, and by what rule, does HQ assign a Step instance to a pane?
  - Option A, at agent start: `hq start engineer implementer --task 3` binds the pane to a role and a Task; it may then start only that role's Steps on that Task (the Playbook names each Step's role). Strong mistake guard; every pane carries a role.
  - Option B, first come: the first pane to `step start` a ready instance holds it. Simple; any pane in a container may take any Step.
  - Option C, A for Engineers and Reviewers, B for standing roles. Matches who starts whom; two rules.
- **C4. Where the Context bank lives.** The Team lead's Context bank is part of the resume pack (ch. 3: built "from the work records, the Context Bank and the decision log"), and Milestone work containers are deleted after Records. Not said: is it a file in the Milestone's branch (Git, survives a dead card) or only in the work container's workspace?
  - Option A, files on `m/<id>`, committed with the Team lead's Steps: survives; adds commits the Reviewer sees.
  - Option B, the workspace only: lost with a dead card, and a restored Team lead rebuilds it by reading again.

## 7. DDD notes

New DDD ideas this round, each in plain words with one factory example. Round 1's (ubiquitous language, entity, value object, knowledge and operational levels, domain event) still hold.

- **Bounded context.** An area inside which each word has one meaning and one model owns the rules.
  - Example: "Milestone" means `m/<id>` with a Team lead on the Floor, and a Backlog.md item in the Shipyard. Two contexts, so neither meaning is wrong.
- **Context map.** The drawing of how contexts relate and what crosses each border. §4 and the diagram.
- **Subdomains: core, supporting, generic.** The *core* is what makes the factory worth building; *supporting* parts are needed but ordinary; *generic* parts are bought or used as they are.
  - Example: the Run and Product definition are core (one-shotting an app rests on them); the Runtime, Code custody, the Desk and Know-how support them; GitHub and Vercel are generic. It says where design care pays most.
- **Customer/supplier.** One context (the customer, downstream) depends on another (the supplier, upstream), and the supplier plans around the customer's needs.
  - Example: the Run asks the Runtime for a Team lead (`hq start milestone M2`); the Runtime decides how, within its caps.
- **Conformist.** The downstream context adopts the upstream's model as it is, with no translation, because it cannot change it.
  - Example: HQ takes GitHub's pull requests and Actions results as GitHub models them.
- **Anticorruption layer.** A translating layer that keeps another context's model from leaking in.
  - Example: HQ turns a Herdr pane showing the plan's limit screen into `step.waiting` with reason `usage-limit`; the Run never learns what a Herdr screen is. Another: `hq issue search` returns only issue numbers, so no stranger's issue text reaches the Manager.
- **Open host service.** One context offers a single, documented way in for all its clients.
  - Example: the context pack. Every engine gets the same pack from `hq step start`, so a Step behaves the same on Claude Code and on Codex.
- **Published language.** A documented format that contexts exchange, owned by none of their internal models.
  - Example: the work-record events in `.factory/events/<step-instance>.jsonl`, and the mailbox's request schemas.
- **Shared kernel.** A small model two contexts own together; neither changes it alone.
  - Example: the library and types under `jzf` and `hq` (D63).
- **Separate ways.** Two contexts that do not integrate at all, because integrating costs more than it gives.
  - Example: the Shipyard's Backlog.md and the Floor's work tree. Only friction issues and package versions cross.

**Not forced.** No context needed a *partnership* or a *big ball of mud* label, and aggregates are named only for the Step instance, the container and the mirror, where they make a rule easier to see.

## 8. Questions this round could not settle

1. Is Product definition (K2) a context the book wants to name, or should it stay inside "the Run" as the documents the roles exchange? The test (one model owns the rules, its words mean things no other context needs) says it is one, but it has no component of its own, only files and roles.
2. Should the Owner's desk include `jzf`'s owner-only commands that act on the Runtime (`upgrade`, `adopt`, `doctor`), or do those belong to a small "Operations" context the book does not yet name (with `jzf away`, token expiry warnings, the dead-man check)?
3. For the interface catalogue: the `hq wait --for` event names in the book are partly examples ("a pull request ready for Examination", "a Milestone merged"). Should the catalogue list them as open, for slice 2?
4. Should the aggregate question for the Run (is the Milestone the root that guards "Tasks one after another" and loop limits?) be Round 3, or left to slice 3?
