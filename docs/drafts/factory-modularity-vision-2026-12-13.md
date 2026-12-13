# The factory as a core plus packages: the long-term vision

Started 13 December 2026, from a design conversation between the owner and Claude as co-founder. Status: **vision, not a decision.** Nothing here changes version 1. It is the direction the Later list row "Lighter mode for small projects; a modular factory the init agent configures" ([chapter 9](jz-factory-book/09-version-1-scope.md)) points at, written down so that version 1's choices do not close the door on it.

"pi" below is the open-source coding-agent harness (pi.dev), not the Raspberry Pi the book runs on.

## The problem

Today the factory is fixed on purpose: "the roles, the Phases and the shape of every instruction are fixed", and a project changes only its Project Choices ([factory README](../../jz-software-factory/README.md)). That is right for proving one design on two apps and the Golden Example. But the owner wants, later, to:

- swap, upgrade or remove any part of the factory (a Phase, a check, a role, the whole Company Protocol),
- add new parts from outside (for example the Examination System below),
- run matrix experiments: the same work through different setups, compared,
- share parts with other people,

and do each of these **without a new architectural decision each time**. A change of parts should be a package change, not a design change.

## The test of success

One question decides whether the architecture works:

> To add, swap, upgrade or remove a part, do we only install, configure or remove a package? Or do we have to edit HQ, edit other parts, or write a new decision?

If it is the second, the architecture failed for that part.

## The model to copy: pi

pi keeps a tiny core: the agent loop and four tools (read, write, edit, bash). Everything else comes as one of a few **kinds** of resource: extensions (code that registers tools and commands and reacts to events), skills, prompt templates and themes. A **package** bundles any of these, is published to npm or git, is installed with `pi install`, and is recorded in global or project settings. The core knows no package by name.

Why that works: the set of kinds is small and fixed, each kind has a contract and a loader, and composition happens through the contract. That is the "Lego" the owner described: a few fixed shapes, one stacking rule, anything built from them.

Hermes Agent (Nous Research) shows the same pattern with different names: plugins with lifecycle hooks, skills, toolsets, MCP servers, a Skills Hub for sharing.

## What the factory already has

The book has more seeds of this than it looks:

| Seed | Where | What it gives |
|---|---|---|
| The Playbook and the Company Protocol are separate folders; a playbook names the protocol it runs on | D64 | Two swappable kinds already |
| HQ enforces the safety guarantees, not the files | D64 | A swapped protocol cannot remove them: the core/package line, already drawn for safety |
| Pins per batch, upgrades at Milestone boundaries | D52 | The start of a lockfile, so a run's setup is known |
| Overlay Skills | [Step Template](../../jz-software-factory/templates/step-template.md#changing-or-adapting-a-skill) | A way to change a part without editing the installed original |
| The engines file | [chapter 4](jz-factory-book/04-running-agents.md) | Engines as a swappable kind |
| A Step is the smallest unit: no children, at most one skill, a "without it" line | Step Template | The locked atom |
| Evaluation Cases and the Evaluation Benchmark | [factory-evaluation.md](../../jz-software-factory/factory-evaluation.md) | The fixed input that matrix experiments need |

## Sketch of the target

### The core: what never changes and is not a package

- **The state and the event log** (HQ, SQLite, the work records in Git).
- **The safety guarantees**, enforced by HQ: only the Git keeper pushes, no secret reaches an agent, agents cannot change CI, the `main` guard.
- **The Step contract**: what a Step accepts, what it hands over, its Done when, its one skill, its Owner Needed Marker. This is the stacking rule. Nobody goes below it.
- **The runner**: containers, the harness adapter, waking agents.
- **The loader**: reads the installed packages, checks they fit together, and produces the one resolved setup a batch runs on.
- **Pins and versions**: every run is described exactly by its resolved setup.

### The kinds of part (each one a package or part of one)

| Kind | Holds | Example |
|---|---|---|
| Playbook | The flow: Flows, Phases, Stages, Steps and their Handovers | `playbooks/default/`, or a lighter one for small projects |
| Protocol | The roles, what each may do, the separations | `protocols/company/`, or a solo protocol |
| Skill | One skill a Step names | An Overlay Skill |
| Engine | How an agent runs | Claude Code, Codex |
| Check | Work that runs at a named point and passes, warns or blocks | The book Examination below |
| Hook | Work that reacts to an event without blocking | Post a summary when a Milestone merges |
| Product template | The kind of product built: a golden path | Web app on Vercel and Neon; later CLI, MCP server, mobile |
| Preset | A named bundle of choices from the above, with defaults | "Web app, defaults": the zero-config start |

A **package** bundles any of these, with a version and what it requires (for example "needs a protocol that has an approver slot").

### Three ways in, by depth

These replace the "three dimensions" picture from the conversation, which was a way to say this, not the design:

1. **Use a preset.** "I want a web app." No choices beyond the Init Questions.
2. **Change parts.** Add a check, swap an engine for one role, replace a Phase, install someone's package.
3. **Replace whole layers.** A different protocol, a different playbook, a new product template.

## A worked example: the Examination System

The owner's idea: agents sit an exam on the book (the project's source of truth). If they cannot answer from it, the book is rewritten. As a side effect we learn which agent or model is best at each role.

As packages, that is two parts:

- **A Check** at the point "the book changed" (or before Planning): N agents answer questions written from the book; below a set score it blocks and opens a Work Request to rewrite the unclear sections.
- **An experiment**: the same exam across engines and models, scored, so the engines file can be set from evidence.

Neither part touches HQ, the Playbook or the Protocol. If the factory cannot take it that way, a named extension point is missing.

## What matrix experiments need

1. **A run is fully described by its resolved setup** (package versions plus choices). D52's pins are the start; they need to cover every package.
2. **A fixed input**: Evaluation Cases and the Benchmark.
3. **Results tied to the setup** that produced them, in the event log.

Then an experiment is: the same cases × N setups, compared on cost (tokens), time and quality.

## Gaps found so far

1. **Roles are named everywhere.** Every Phase and Step names a role (Manager, Team lead, Tester). Removing or replacing the Company Protocol would mean editing every Phase file: exactly the "new decision every time" the owner wants to avoid. The likely fix: a Step names a **slot** (for example "approver", "builder", "independent checker", "blind tester"), and a protocol binds each slot to a role. A playbook says which slots it needs; the loader checks that the protocol fills them.
2. **Which separations are core, and which are the protocol's opinion?** "The Tester never sees the Implementer's code" is a quality opinion of this protocol. "No agent sees a secret" is safety. Only safety belongs in the core. Each separation needs to be sorted into one of the two.
3. **Prose has no machine-checked contract yet.** The factory is "instructions agents read, no scripts, no configuration parser". A loader needs each part to state, in a form it can check, what it accepts, hands over, requires and provides. That is a real change: prose plus a small manifest per part. The prose stays what agents read.
4. **Agents should read the resolved factory, not N packages.** The loader should produce one rendered view per batch (the Phases, Steps and roles in force), so an agent reads a factory as easily as today, however many packages built it.
5. **Extension points have no names yet.** "The book changed", "before Planning", "a Milestone merged", "a Step finished" are events HQ already sees (D30). They need stable names and a stated payload before outside parts can hook into them.
6. **This does not mean building our own agent harness.** D1 (no harness of our own) still holds. The modularity is in the factory's process layer, above the harness.

## What to do now and what to do later

**Now, during version 1 (cheap, keeps the door open):**

- Keep this vision written down (this file), and link it from the Later list.
- When a version 1 choice would make one of the gaps above worse (for example a new rule that hard-codes a role name where a slot would do), say so at the time and prefer the open option when it costs about the same.
- Make D52's pins cover everything a run depends on, so experiments can start from them later.

**After the two apps and the Golden Example (a roadmap track, order to decide):**

1. Sort the separations into core and protocol (gap 2).
2. Slots instead of role names in the Playbook (gap 1).
3. A small manifest per part and a loader that checks fit and renders the resolved factory (gaps 3, 4).
4. Named extension points for Checks and Hooks (gap 5).
5. Packages: install, pin, upgrade and remove; presets.
6. The matrix runner over Evaluation Cases.
7. The first outside package: the Examination System.

## Open questions

- What is a "Flow" exactly: a named run of Phases (for example a hotfix flow that skips Planning), or something else?
- Is the product template (web app, CLI, mobile) its own kind, or a kind of preset?
- Where do packages live and how are they trusted? pi and Hermes both warn that a package can run code and steer agents.
- How much of the loader is HQ, and how much is a build step run before a batch starts?

## Sources

- [pi: packages documentation](https://unpkg.com/@mariozechner/pi-coding-agent@0.68.0/docs/packages.md)
- [A deep dive into Pi](https://flaviocopes.com/pi/)
- [Hermes Agent documentation](https://hermes-agent.nousresearch.com/docs)
