# JZ Software Factory architecture, design session of 4 December 2026

Working record of the design conversation started from [the session prompt](architecture-session-prompt-2026-12-04.md). It builds on [the machinery design record](machinery-design-2026-12-04.md) and does not reopen what that record settles. Nothing here is a rule yet (see [the drafts README](README.md)).

## Decisions

| # | Subject | Decision | Status |
|---|---|---|---|
| A1 | Session scope | Moments that follow the calendar (a start of the day, when Idea Drafts reach the owner) are left out of this session. The session designs the factory independent of time. | Agreed |
| A2 | Way of working | Top-down: first every phase at the highest level, with its input and output only; then deeper into each phase. Architecture is shown with diagrams. | Agreed |
| A3 | Phases of the factory | Five phases, each one's output the next one's input; see below. The diagram shows only the phases and how they connect. | Agreed |
| A4 | Self-improvement and self-maintenance | Missing from the phases picture (today only the Pit Stop inside Delivery). Left out for now to keep the picture simple; to be integrated later. | Deferred by the owner |
| A5 | One base template for Phase, Stage and Step | Every Phase, Stage and Step is described with the same small base (the Process Element Template, below), which each level may extend but never strip. | Agreed (8 fields) |
| A6 | A template per level | Phase Template, Stage Template and Step Template each extend the Process Element Template. A Phase must contain at least one Stage, a Stage at least one Step. The owner's idea. | Agreed |
| A7 | Skills in the templates | The owner wants the skills an element uses, each skill's input and output, and their order and parallelism captured. Decided: no separate skill graph. One Step uses at most one skill; input, output, order and parallelism live on the Steps (see below). | Agreed (manager's proposal) |
| A8 | JZ Software Factory as a framework | Grown in this repository as its own top-level directory: an opinionated core plus a small set of project choices (like Next.js). Version 1 meets the owner's needs only, with just enough flexibility to experiment (for example Osmani's skills in one project, Matt Pocock's in another). | Agreed in principle; the manager's cautions below |
| P1 | Planning Input Kinds | Planning accepts a fixed list of input kinds, named so an agent knows what can arrive (below). Not a schema. Each input has one kind (Feature Request, Enhancement Request, Bug Report, Performance Report, Spec Correction) and one source (Owner, Users, Delivery); see "P1 revised" below. | Agreed |
| D1 | When Tasks are cut | Just in time: Decomposition produces the Milestone Map only; each Milestone's Team lead cuts its Tasks in Delivery's Research Stage, and the Manager examines them. | Agreed |
| D2 | Decomposition Stages | Three Stages; see section D. | Agreed |
| D3 | Change to Delivery | Delivery's Research Stage gains a job: the Team lead cuts the Milestone's Tasks there, and the Manager examines them (follows from D1). | Agreed |
| R1 | Release unit | One batch = one Planning run = one spec = one Release. The owner picks a batch from the pool of waiting requests (GitHub issues, the owner's ideas, Idea Drafts) and approves the deploy. A batch with mixed kinds takes the strictest Planning path. An urgent bug is always a batch of its own, because a Release waits for the slowest item in its batch. Planning therefore accepts a batch of inputs, not one input. | Agreed |
| R2 | Glossary terms for the pool and the batch | **Work Request Pool** (every request waiting for Planning) and **Release Batch** (the requests taken into one Planning run, which become one spec and one Release). Once Planning ends, nothing joins or leaves a Release Batch without a new spec. | Agreed (manager's names) |
| R3 | Release Stages | Three Stages; see section R. | Agreed |
| F1 | Feedback Stages | Two Stages; the Work Request Pool lives in Backlog; see section F. | Agreed |
| R4 | Half-delivered batches on `main` | Found while designing the Manager: if two Release Batches run at once, releasing one would also ship the other's Milestones already merged to `main`. Candidate fixes: one batch in Delivery at a time; or each Release Batch merges its Milestones into its own batch branch, and Release merges that branch into `main`. Agreed: option B, a branch per batch (section R4 at the end). | Agreed |
| R5 | Batch size cap | The owner's idea: score each request, cap the batch's sum. Section R5, with the manager's five changes. | Agreed |
| S9 | How the design is written into the protocol | Option A: build beside in `jz-software-factory/`, then switch in one pull request, in two batches. Section S9. | Agreed |
| M1 | Manager lifespan | One Manager per Release Batch: born when the owner picks a batch, ends after its Release. Bug batches may run beside a normal batch, which makes R4 necessary to solve. | Agreed |
| M2 | The Manager is an overseer | It mostly examines other agents' work and decides; it does work itself only when starting an agent is not worth it. Planning and the other phases are run by agents it starts and whose output it examines. The owner's idea. | Agreed |
| M3 | Spike: can the owner talk to an agent another agent started? | The manager had said no; the owner is about 95% sure yes in the Claude desktop app, Codex app, Claude Code and Codex CLI. In the Claude desktop app a session can start another session that the owner opens and talks to (verified from the app's own tool description). In the CLI versions the owner will use Herdr, which makes it certain there. Left to test: the Codex app. | Agreed, to run (Codex app only) |
| M4 | Planning roles | Owner proposed a Product Owner (intent) and a Solutions or Systems Architect (shaping, with technical choices). Agreed: **Product Analyst** (Planning Intake, Intent Interview, product side of Option Shaping) and **Solutions Architect** (technical side of Option Shaping, Spec Writing, Decomposition's Survey and Slicing), as in section M. | Agreed |
| M5 | Stack Choices go to the owner | The owner is a full-stack web developer and wants a say in big, impactful technical choices, and may research an unfamiliar option before answering. The Solutions Architect brings a Stack Choice to the owner with a short comparison and waits; smaller library choices it decides and records. Which choices count: section M. This moves those choices from the Manager to the owner's list in decision rights. | Agreed (9 categories) |
| M6 | Who runs each phase | Role map in section M. | Agreed |
| T1 | What a Task is | A definition an agent can check, in section T. The five tests hold; the limits are set by T2. | Agreed |
| T2 | Task limits: values and where they live | Owner: up to 5 criteria and up to 15 files, kept out of the prose so they are easy to change for experiments. Agreed after the manager's push-back: up to 5 criteria and up to 8 files, in a metadata block at the top of the Task definition file. See section T. | Agreed |
| W1 | How a Task is worked | Three Task Ways, in section W. The owner's change: Contract First is the default; the Team lead may pick a looser Way only by showing why. | Agreed |
| W2 | Signals for picking a looser Way | A checklist the Team lead runs per Task, in section W. | Agreed |
| RP1 | How Repair work is reviewed and proven | A review for form plus a behaviour check for effect, in section RP. | Agreed (option A) |
| SK1 | How an installed skill is adapted | A committed overlay skill under a new name, in section SK. | Agreed |
| B1 | The blind Tester and the Referee | The owner's design, in section B. The Referee is a sibling of the Engineers: three levels (option A). | Agreed |
| S10 | New subject: Factory evaluation | Added by the owner, last on the list. See sections S10 and E1. | Agreed (E1); experiment details open |
| E1 | What an evaluation case is, and when capture starts | Section E1. | Agreed |
| X1 | After version 1: slots with supported presets | The owner's idea, recorded as Backlog DRAFT-1. Not acted on now. | Parked |
| P2 | Planning Stages | Five Stages, and which ones each input kind runs; see below. Option Shaping is required (the owner's change), except for a Bug Report, whose fix options are a technical choice for Delivery. | Agreed |
| A9 | Owner Needed marker | Every diagram of the factory marks each node the owner takes part in: a filled dot at the left of the box when the owner is always needed, a hollow dot when only on some paths. | Agreed (the owner's request) |
| P0 | Planning, inspiration | Planning is designed with Addy Osmani's Define-phase skills in mind: `interview-me`, `idea-refine`, `spec-driven-development`. | Agreed |

## A3. The phases (first draft, proposed by the manager)

| Phase | Input | Output | State |
|---|---|---|---|
| 1 Planning | A vague idea or request from the owner | An approved spec: one file in the repository | Not designed |
| 2 Decomposition | The approved spec | The Milestone Map: Milestones in Backlog, ordered, each linked to the spec; Tasks are cut later, in Delivery (D1) | Not designed |
| 3 Delivery | One Milestone with its Tasks | A merged pull request and a milestone report; the Pit Stop after it | Designed (Delivery Cycle) |
| 4 Release | Merged Milestones on `main` | A live version, deployed and smoke-proven | Not designed |
| 5 Feedback | Real use: users, bug reports, logs | Idea Drafts and bug reports, which go back to Planning | Not designed |

Each phase hands exactly one thing to the next (its handover): the output of one phase is the input of the next. Delivery repeats once per Milestone. Feedback's Idea Drafts become new ideas, which closes the loop back to Planning. The owner asked that diagrams of the phases show these connections and the direction of flow.

Points for the owner, with the manager's recommendation:

- **Decomposition as its own phase** rather than a part of Planning: it can be run again when the spec changes, without repeating the interview. Recommended.
- **Release and Feedback inside the factory**: without them the factory ends at a merge and never learns whether the software works for its users. Recommended, kept small.

## A5. Process Element Template (proposed by the manager)

Every Phase, Stage and Step is a Process Element and is described with these fields. A level may add fields; it never drops one. A field that does not apply says "none" and why.

| Field | Holds |
|---|---|
| Name | A name that explains itself (the naming rule) |
| Purpose | One line: why it exists |
| Accepts | Its input, by named kind |
| Produces | Its output, the handover to the next element |
| Run by | The role that runs it |
| Contains | Its child elements, in order (Stages of a Phase, Steps of a Stage); none for a Step |
| Done when | The exit check an agent can verify, and who approves, if anyone |
| Skills | Optional: the agent skills it works best with; it must run without them |

Extensions: a Phase adds nothing yet; a Stage may add Rounds (it repeats); a Step is the smallest unit and has no children.

## P1. Planning Input Kinds (proposed by the manager)

| Kind | From | Example |
|---|---|---|
| Owner Idea | The owner | "Add a gallery of past jobs" |
| User Feature Request | Users of the live software | "Let me reuse a prompt" |
| Bug Report | Users or Feedback | "Download fails for long videos" |
| Performance Report | Users or Feedback | "Jobs take minutes to start" |
| Spec Correction | Delivery, when it finds the spec wrong or missing a decision | "The spec never says what happens to a cancelled job" |

Machinery inputs are out, with self-improvement (A4).

## P1 revised. Input kind and source, separated (proposed by the manager)

The owner renamed User Feature Request to Feature Request and added Enhancement Request. The manager's push-back: "Owner Idea" is a source, not a kind, so the list mixed two things. Proposed: every Planning input has one kind and one source.

| Kind | Means | Planning path |
|---|---|---|
| Feature Request | A capability that does not exist yet | New spec, or a new section of one |
| Enhancement Request | A change to a capability already shipped | Delta spec |
| Bug Report | Shipped behaviour differs from the spec | Delta spec, often very short |
| Performance Report | Shipped behaviour is too slow or too costly | Delta spec with a measurable target |
| Spec Correction | Delivery found the spec wrong or missing a decision | Spec edit before the Milestone continues |

Sources: Owner, Users (through Feedback), Delivery. A kind is kept only if it changes what Planning does; Feature and Enhancement pass that test because they lead to different spec paths.

## A7. Skills in the templates: the manager's push-back

The need is real: a Stage that uses skills A, B and C should say that B needs A's output and C can run beside them. The manager's objection is to recording it as a skill graph beside the Steps:

- It would be a second workflow inside the workflow. Steps already have Accepts, Produces and an order; a skill graph would repeat them and drift from them.
- It would couple the factory to one skill pack, against the agreed light coupling: with the skills removed, the Stage would lose its flow.

Proposed instead: one Step uses at most one skill. Input, output and order then live where they already are: the Step's Accepts and Produces, and the parent Stage's Contains, which marks which Steps run after which and which can run in parallel. The Step also says what it does without the skill. Swapping skill packs then changes only the Skills field of some Steps.

## A8. The framework: the manager's cautions

- A framework is extracted from one working use, not designed ahead of it. Keep version 1 to the decisions this project needs.
- Draw the line on day one between the Factory Core (fixed: the roles, the phases, the templates) and Project Choices (the skill pack, the way a Task is worked, the rigor level). The core never reads a project's name.
- Directory name proposed: `jz-software-factory/` at the repository root. It holds the design and, later, the core. This project's own choices stay outside it.

## P2. Planning Stages (proposed by the manager)

| Stage | Purpose | Produces | Run by | Skill it works best with | Done when |
|---|---|---|---|---|---|
| 1 Planning Intake | Name the input's kind and source, find duplicates, choose the path below | Classified Planning Request | Manager | none | Kind, source and path recorded |
| 2 Intent Interview | Find what is really wanted, one question at a time | Statement of Intent (outcome, user, success, constraint, out of scope) | Manager with the owner | `interview-me` | The owner says an explicit yes |
| 3 Option Shaping | Widen a rough intent into options, then choose one | Chosen Option, with the rejected ones and why | Manager with the owner | `idea-refine` (not installed yet) | The owner picks one |
| 4 Spec Writing | Surface assumptions, then write the spec or delta spec; a capability map first when the request holds several independent capabilities | Draft Spec | Manager for now (see subject 3) | `spec-driven-development` | Every success criterion is testable |
| 5 Spec Approval | A fresh reviewer looks for gaps and untestable criteria, then the approver says yes | Approved Spec | Fresh reviewer, then the approver | none | The approver's explicit yes |

Which Stages each input kind runs:

| Kind | 1 | 2 | 3 | 4 | 5 approver |
|---|---|---|---|---|---|
| Feature Request | yes | yes | yes | new spec or section | Owner |
| Enhancement Request | yes | yes, short | yes | delta spec | Owner |
| Bug Report | yes | no | no | delta spec: expected versus actual | Manager (the spec does not change) |
| Performance Report | yes | yes, short: the target | yes | delta spec with a measurable target | Owner |
| Spec Correction | yes | yes, short: the missing decision | yes | spec edit | Owner |

Owner involvement: Stages 2 and 3 always need the owner. Stage 4 needs the owner for the assumptions check (the agent lists its assumptions before writing; the owner corrects them). Stage 5 needs the owner as approver on every path but a Bug Report.

Cost: Stages 2 to 5 take the owner's time; the paths keep that to the kinds that change what the software is meant to do.

## D. Decomposition (in progress)

Problem, as the manager restated it: Decomposition takes one Approved Spec (or delta spec) and turns it into Milestones, in order, each linked to the spec sections it delivers, and ready for Delivery. Fixed already: a Milestone is one branch and one pull request with up to 8 Tasks; what a Task is stays subject 4. Inspiration: `planning-and-task-breakdown` (dependency graph, vertical slices, each task with acceptance criteria and verification, checkpoints).

D1, agreed (option B): when Tasks are cut. The manager pushes back on cutting every Milestone's Tasks up front: Tasks for a later Milestone go stale as the earlier ones change the code, and they would be cut by an agent without the context the Milestone's Team lead builds in its Research Stage. Proposed: Decomposition produces the full Milestone Map only; each Milestone's Tasks are cut just in time by its Team lead in Delivery's Research Stage, and the Manager examines them. Alternative: everything up front, as first described.

D2, agreed: the Decomposition Stages.

| Stage | Purpose | Produces | Run by | Skill | Done when |
|---|---|---|---|---|---|
| 1 Spec and Code Survey | Read the spec and the code it touches; map what depends on what, and the risks | Dependency Map | Manager for now (see subject 3); Scouts allowed | `planning-and-task-breakdown` (its dependency graph) | Every spec section appears on the map |
| 2 Milestone Slicing | Cut vertical Milestones: each delivers something a Proof Walk can show, links to its spec sections, fits in up to 8 Tasks, riskiest first | Draft Milestone Map | Manager for now | `planning-and-task-breakdown` (vertical slicing) | Each Milestone has its spec links, its proof idea and its dependencies |
| 3 Milestone Map Approval | A fresh reviewer checks that every success criterion of the spec belongs to exactly one Milestone and that the order has no cycle; then the approver says yes; then the Milestones are recorded in Backlog | Milestone Map in Backlog | Fresh reviewer, then the approver | none | The approver's explicit yes and the Backlog entries exist |

Approver: the owner when the spec came from a Feature, Enhancement or Performance input (the order of what ships is a product choice); the Manager for a Bug Report or a Spec Correction, which usually make one Milestone.
## R. Release (in progress)

R1 is in the decision table. Glossary candidates, for the root GLOSSARY.md when the naming rule comes into force:

| Owner's name | Manager's name | Meaning |
|---|---|---|
| Input Work Pool | Work Request Pool | Every request waiting for Planning: GitHub issues from users, the owner's ideas, Idea Drafts. Each has a kind and a source (P1). |
| Work Batch | Release Batch | The requests the owner takes from the pool into one Planning run; it becomes one spec and one Release. |

The manager's reasons: the pool's items are requests, already named so in P1 ("Feature Request", "Bug Report"), and "input" says nothing to someone away for weeks; "Release Batch" says what the batch becomes, which is the rule an agent must not break (nothing joins or leaves it after Planning without a new spec).
R3, agreed: the Release Stages. Inspiration: `shipping-and-launch`.

| Stage | Purpose | Produces | Run by | Skill | Done when |
|---|---|---|---|---|---|
| 1 Release Readiness | Run the pre-launch checklist on `main` (no secret, migrations safe, configuration set), write the release notes from the spec, write the rollback plan | Release Candidate | Manager for now | `shipping-and-launch` | Checklist passed, notes and rollback plan written |
| 2 Deploy Approval | The owner reads the notes and the rollback plan and says yes; a deployment is always on the owner's list | Approved Release, with its version tag | Owner | none | The owner's explicit yes |
| 3 Deploy and Verify | Deploy, run the smoke Proof Walk against the live service with synthetic data, watch the logs for a short window; on failure, run the rollback plan | Live version, or a rollback | Manager for now | `shipping-and-launch` | Smoke proof green, or rollback done and a Bug Report in the Work Request Pool |

Left out on purpose for version 1, as the rigor level is balanced and the audience small: feature flags, staged rollout, error budgets. A failed Release adds Release as a fourth source of requests (next to Owner, Users and Delivery).
## F. Feedback (in progress)

F1, agreed: the Feedback Stages. Input: real use (GitHub issues from users, the live service's error logs, the owner's own notes). Output: Work Requests in the Work Request Pool. Feedback never picks a Release Batch; the owner does.

| Stage | Purpose | Produces | Run by | Skill | Done when |
|---|---|---|---|---|---|
| 1 Signal Collection | Gather what arrived since the last run: new GitHub issues, errors in the logs, the owner's notes | Raw Signals, each with its source and a link | Manager for now | none | Every new signal is listed |
| 2 Signal Triage | Drop duplicates of what is already in the pool; reproduce each bug with synthetic data; give each signal a kind (P1) and an Impact (Blocker, Critical, Major, Minor, the Pit Stop's scale); add it to the pool with its evidence and a link back | Work Requests in the Work Request Pool | Manager for now | `debugging-and-error-recovery` (not installed) for reproducing | Every signal is in the pool, merged into an existing request, or closed with a reason |

- The Work Request Pool lives in Backlog, as draft entries (where the Product Idea Drafts already are), each linking its GitHub issue. One pool, in the tool the agents already use.
- A Blocker is an escalation to the owner at once; everything else waits for the owner to pick a Release Batch.
- Replying to users on their issues is a message to someone, so it stays on the owner's list; version 1 does not reply.
## M. The Manager role (in progress)

Problem, as the manager restated it: today the protocol gives the Manager planning, briefing Team leads, decisions on the owner's behalf, examining pull requests, merging, milestone reports, improvement decisions and its own handover. This design adds running Planning, Decomposition, Release and Feedback. Its context fills, its quality falls, and handovers come often. Hard limit: only a session the owner talks to can interview the owner; the agents it starts cannot. To design: what the Manager keeps and what it hands to other roles, and when a new Manager is created.

M1, open: the Manager's lifespan.

| Option | New Manager when | For | Against |
|---|---|---|---|
| A. Long-lived (today) | Its context is stale; a handover | Keeps cross-batch knowledge in one head | Context grows without limit; handovers are costly and come at random moments |
| B. One per Release Batch (manager's recommendation) | The owner picks a Release Batch; it ends after Release | Context bounded by one batch; a clear answer to "when"; the start-up cost is re-reading the protocol | Cross-batch knowledge must live in the repository; parallel batches hit R4 |
| C. One per phase run | Each phase starts | Smallest context | The owner re-explains the batch at each phase; Planning's intent is lost before Delivery |
M4, the manager's view of the owner's proposal:

- Two roles are worth their cost only if they split at a handover. They do: the Statement of Intent and the chosen product option are a clean handover from the first role to the second.
- "Product Owner" collides with "Owner", the human. In Scrum the product owner is the person who decides the product, and here that is the owner. Proposed name: **Product Analyst** (runs Planning Intake, Intent Interview and the product side of Option Shaping).
- **Solutions Architect** is a good name. Proposed scope: the technical side of Option Shaping, Spec Writing, and also Decomposition's Survey and Slicing, which are architecture work.
- Technical options shown to the owner only when a choice passes the decision-rights test (hard to undo, costs money, changes the approved scope); for example REST against WebSockets. A library choice is decided and recorded by the Solutions Architect, as the Manager decides libraries today.
- Cost: one more agent start per Release Batch, and the owner talks to two agents in Planning instead of one.
M5, proposed: what counts as a Stack Choice (the owner decides) rather than a library choice (the Solutions Architect decides and records). A choice is a Stack Choice when it is in one of these categories, or when replacing it later would touch a large part of the code:

The examples only show what a choice in each category looks like, so an agent recognises one. They are not defaults of the factory and not recommendations for any project. The categories belong to the factory, not to one project; a category a project never meets (a UI framework for a server) simply never comes up.

| Category | What such a choice looks like |
|---|---|
| Language or runtime | TypeScript, Node, Bun, Deno |
| UI framework or rendering approach | React, Svelte, Astro; server or client rendering |
| Communication style | REST, WebSockets, GraphQL, RPC |
| Schema and validation | Zod, Valibot, TypeBox |
| Data fetching and client state | TanStack Query, SWR |
| Data storage and its access layer | PostgreSQL, SQLite; Drizzle, Prisma |
| Authentication approach | Sessions, tokens, a provider |
| Hosting and deployment target | Northflank, Cloudflare |
| Testing framework | Vitest, Playwright |

Everything else (a date library, a small utility) is a library choice. Cost: Planning waits while the owner researches; that is the owner's chosen trade.

M6, agreed by the owner: who runs each phase, and what the Manager keeps.

| Phase | Run by | The Manager's part |
|---|---|---|
| Planning | Product Analyst, then Solutions Architect (sessions the owner talks to) | Starts and briefs them; examines the Draft Spec before the owner's approval |
| Decomposition | Solutions Architect (same session as Planning, which already holds the context) | Examines the Draft Milestone Map; approves it when the owner is not the approver |
| Delivery | A Team lead per Milestone, with its Engineers (as today); Repair by a Team lead | Brief, Examine, merge, milestone report; runs the Pit Stop's Agent Quick Triage and brings the Triage Cards to the owner |
| Release | Release Engineer (new role) | Examines the Release Candidate before the owner's Deploy Approval; reports the Release |
| Feedback | Product Analyst, in a session of its own outside any batch, started by the owner | None: Feedback is outside a batch, so outside a Manager's life |

The Manager keeps: starting and briefing each role, examining each phase's output, decisions on the owner's behalf, merging, reports, the Pit Stop's triage, and a closing report when its Release Batch ends. It hands off every piece of hands-on work. New roles: Product Analyst, Solutions Architect, Release Engineer. Cost: three more agent starts per batch, each re-reading its own instructions; the gain is a Manager whose context holds only briefs, examinations and decisions.
## T. What a Task is

Settled before this session: a Milestone has up to 8 Tasks and no minimum. The problem: "half a day to a day" is a feeling, not a check an agent can run.

T1, proposed: a Task is the smallest piece of a Milestone that one Engineer can finish and prove alone. The Team lead checks every Task it cuts against these five tests; a Task that fails one is split or merged.

1. **One outcome.** The title names one change someone could observe. An "and" in the title means two Tasks.
2. **At most 3 acceptance criteria**, each one testable.
3. **Each criterion names its proof**: the test or command that shows it holds.
4. **Small footprint**: at most 5 files changed, not counting tests, inside one area of the code.
5. **Stands alone**: once merged, the build and the tests stay green, without waiting for another Task.

The lower bound: a Task must change something someone could check. "Add a type" or "rename a helper" is part of a Task, not a Task, because each Task costs a full brief and examination.

Left out on purpose: a time estimate (an agent cannot check it) and token counts (they change with the model).

T2, agreed: option A below (5 criteria, 8 files, in a metadata block). The owner: 3 criteria and 5 files are too rigid; if capped, up to 5 criteria and up to 15 files, and the values should sit in a config file or a metadata section, not in the prose, so they are easy to change for experiments.

The manager's push-back:

- 5 criteria: fine.
- 15 files: too large as a default. The `planning-and-task-breakdown` skill calls 5 to 8 files Large and 8 or more "too large, break it down". Proposed default 8; the experiments in S10 decide whether 15 is better.
- Where the values live: a metadata block at the top of the Task definition file (one place, read by every agent that uses it), not a separate config file. This keeps the owner's rule from subject 5, "instructions, not a harness and config files", and still gives one place to change.

## S10. Factory evaluation (new subject, added by the owner)

To discuss after subject 9. The owner's idea: prepare to reproduce this project's development so the factory can be tested on real work and measured.

- Store Task definitions (and the specs above them) in a form that can be fed to the factory again.
- Add metrics and analytics so a change to the factory can be judged better or worse.
- What matters: quality, speed and cost.
- The tunable values are the experiment's coefficients, for example Task size against model: smaller Tasks may cost more tokens on Opus but run well, faster and cheaper, on Sonnet or Haiku.

The manager's first notes, for when the subject opens:

- A replayable case needs three things together: the spec or Task, the commit the work started from, and the checks that judge the result. A Task alone cannot be replayed, because the code it ran on has moved on.
- Agent runs vary from one run to the next. One run per setting cannot tell a real gain from noise, so each setting needs several runs, and the cost multiplies.
- Quality needs a measure an agent cannot game: the hidden checks of the case, not the agent's own tests.

## W. How a Task is worked (in progress)

The fixed part is the Manager and the Team lead (the supervisor and context bank of a Milestone). Below the Team lead, a project chooses how a Task is worked, by instructions, not by a harness or config files.

W1, proposed: a **Task Way** is a Stage Template whose Steps say how one Task goes from brief to proven. The framework ships three; a project names its default in its Project Choices, in the same metadata block style as T2.

| Task Way | Steps | Gain | Cost |
|---|---|---|---|
| Build then Test | Implement; write tests; run; fix | Fewest turns | Tests tend to confirm the code as written, not the criteria |
| Test First (red to green), the owner's leaning for the default | Write failing tests from the criteria; confirm they fail; implement until green; tidy | Tests come from the criteria, before the code exists | One more turn per Task |
| Contract First (stricter) | Write the Task's contract (inputs, outputs, errors, the interface it touches); the Team lead examines it; then Test First | Interface mistakes caught before any code | One more examination per Task; worth it for interfaces others depend on |

"Spec-driven" at Task level is named Contract First here, because the spec already exists from Planning; what a Task can add is a smaller contract under it.

Choosing per Task: the Team lead may pick a stricter Way than the project default for a risky Task, never a looser one, and says why in the Task. The push-back: a free choice per Task makes every Task a judgment call and muddies the S10 measurements, because results would mix Ways.

Subject 6 (the Tester who writes tests without seeing the code) plugs into Test First and Contract First as a change to who runs the test Steps, not as a fourth Way.

W1, agreed with the owner's change: **Contract First is the default.** The Team lead may pick Test First or Build then Test for a Task only by showing why, against the signals in W2. This replaces "stricter only". The owner expects the Team lead to pick a looser Way most of the time; the default is the safe fall-back when it is not sure.

W2, agreed: the signals. The Team lead answers them for each Task and writes the answers in the Task, one line each.

**Contract First stays** if any of these is true:

1. The Task adds or changes an interface something else uses: another Task, another Milestone, or an outside caller (a public API, a tool schema, a database schema, a file format).
2. The Task touches authentication, permissions, money or cost, or deletes data.
3. A criterion is about errors that cross a boundary (what a caller sees when something fails).

**Test First** is allowed when none of the above is true and every criterion is a behaviour a test can check before the code exists.

**Build then Test** is allowed only when, in addition, the behaviour cannot usefully be tested before the code exists: visual layout, wiring that only joins finished parts, or a spike whose code is thrown away.

The manager's push-back: if the answers become copy-pasted boilerplate, the default means nothing. Two guards: the answers are one line per signal, quick to write and to check, and the Manager's Examine looks at them. Recording the Way and its answers in every Task also gives S10 a variable to measure: whether looser Ways chosen this way cost quality.

## B. The blind Tester and the Referee (in progress)

The owner's design, to be designed and not argued away: the Tester writes tests from the same context as the Implementer without seeing the code; a new agent joins code and tests, runs them, and judges which side a failure belongs to, so the Team lead's context stays clean.

What the tools support, checked first:

- Codex: deeper nesting works; the protocol uses three levels by choice (`docs/company-protocol/codex.md`, Limits).
- Claude Code: three levels are proven (Manager, Team lead, Engineers; `docs/company-protocol/claude-code.md`, Limits). A fourth is not verified.

B1, agreed:

- The input of both Engineers is the Task's contract (Contract First) or its criteria (Test First). The Implementer never sees the tests; the Tester never sees the code. Each works in its own worktree.
- The **Referee** (new role) joins both, runs the tests, and gives the Team lead one verdict: green, or each failure with its side.
  - Code side: the code breaks the contract. Back to the Implementer, with the failing case described in contract terms, not the test's code, so the Implementer cannot write to the test.
  - Test side: the test asserts something the contract does not say. Back to the Tester, with the clause it misread.
  - Contract side: the contract allows both readings. Up to the Team lead, who fixes the contract; both sides then rework.
- At most 3 Referee rounds per Task; the fourth goes to the Team lead. Like the Task limits, the number sits in the metadata block.
- Build then Test keeps today's way: the Implementer writes its own tests. No blind Tester, no Referee.
- Today's `tester` profile (edge cases after implementing, by mutation) is a different job. Whether it stays, after the Referee's green, is left for subject 7 or the protocol.

Agreed: option A, three levels. Option B stays possible after a Claude Code spike; it would change only who starts the Engineers.

- **A, three levels:** the Team lead starts the Implementer and the Tester in parallel, then the Referee with both results. The Referee is a sibling, not a parent. Works today in both tools.
- **B, four levels (the owner's shape):** the Team lead starts a Referee that starts both Engineers and runs the whole loop. The Team lead's context is cleaner still (one brief, one verdict). Works in Codex; Claude Code needs a spike.

Cost of B1: one more agent per Task, and the two Engineers' runs in parallel. Gain: tests that come from the contract, not from the code.

## RP. Repair (in progress)

The problem: Repair (the Pit Stop's third Stage, `docs/drafts/machinery-design-2026-12-04.md`) changes instructions, skills and agent profiles. A code reviewer cannot judge such a change and a test cannot prove it. Today only the agent docs review exists, and it judges form (the right file, no duplication, actionable), not whether agents now behave differently.

RP1, agreed (option A): two checks for each Machinery Improvement Order.

1. **Form:** the agent docs review, as today, by a fresh `agent-docs-reviewer`.
2. **Effect, a behaviour check (red to green for instructions):** the Team lead writes the scenario that went wrong (the situation, the brief, the expected behaviour) from the order's evidence. A fresh agent runs the scenario on the old instructions (it should go wrong: red) and on the new ones (it should go right: green); a judge agent, given only the expected behaviour, rules on each run. Because agent runs vary, each side runs 3 times and green needs all 3. The count sits in the metadata block.

When a scenario cannot be staged (the failure needs a whole Milestone to show), the order is proven by **observation**: its card is marked "watching", and the next Pit Stop's triage checks whether it came back.

For machinery Tasks, the T1 footprint test reads "one principle per Task" instead of a file count, because one instruction change can rightly touch many files.

Cost: about 6 agent runs and 6 judgments per staged order. Gain: proof that the change changes behaviour, and every scenario is a stored case for S10.

The owner's reason for paying the cost: machinery files are the factory's real value, reused across projects once proven.

## SK. Agent skills (in progress)

Already settled: A7 (one skill per Step at most; each Step says what it does without the skill, so the factory runs without skills) and A8 (the skill pack is a Project Choice). The owner's plan: use Addy Osmani's skills fully first, then consider others or adapt them.

What is left: how a skill is adapted. Installed skills are restored from `skills-lock.json` and ignored by Git (`docs/CONVENTIONS.md`, Skills), so an edit to an installed copy is lost at the next restore and never reaches another project.

SK1, agreed: an adaptation is a **new skill, committed, under a new name** (for example `jz-spec-driven-development`), that says which installed skill and version it starts from and what it changes. The Step's Skills field then names the new skill. The installed original stays untouched and keeps updating.

Changing a Step's skill is machinery work: it goes through Repair and its behaviour check (RP1), the same as any instruction change.

Cost: an adapted skill no longer receives upstream fixes; someone has to compare it with each new upstream version. Gain: adaptations survive restores, travel with the framework to other projects, and are proven before use.

## R4. Half-delivered batches on `main` (agreed: option B)

The problem: an urgent bug batch may run beside a normal batch (M1). If both merge their Milestones into `main`, the bug batch's Release also ships the normal batch's unfinished Milestones.

| Option | How | Gain | Cost |
|---|---|---|---|
| A. One batch in Delivery at a time | Batches queue | Simplest | An urgent bug waits for a whole Milestone, or the running batch must pause |
| B. A batch branch per Release Batch (manager's recommendation) | Each batch's Milestones merge into `batch/<name>`, cut from `main`; Release merges that branch into `main`; after any Release, the Manager of every other open batch merges `main` into its batch branch at once | Bugs ship alone and fast; `main` holds only released work | A long-lived branch per batch; conflicts grow with the batch's length; CI must run on batch branches |
| C. Feature flags | Unfinished work merges dark | No long-lived branches | Left out of Release on purpose (R3); flag code in every feature |

Why B: `main` then always equals what is released, which makes rollback and the S10 replays (start from a known commit) simpler. The cost is kept small by the merge-`main`-in-at-once rule and by small batches.

## R5. Batch size cap (agreed, with the manager's five changes)

The owner's idea: before a set of picked requests becomes a Release Batch, an agent scores each one from 1 to 5 for how big the job is (complexity, blast radius, tests to write, all flattened into one number). The batch has a cap (an example: 20). The sum tells the owner whether there is room to add more or a need to remove some. It enforces the "small batches" rule that R4's option B depends on.

The manager's changes:

1. **Anchor the score to the factory's own units**, so it can be checked afterwards: 1 = one Task; 2 = two or three Tasks; 3 = one Milestone; 4 = two Milestones; 5 = too big to batch, split it first (like an XL Task). Comparing the score with the Tasks and Milestones actually cut gives S10 a calibration measure.
2. **Score when a request enters the pool, not when the owner picks.** Signal Triage (Feedback) already handles each user request, and Planning Intake can score the owner's own; the sum is then instant while the owner picks, with no extra phase.
3. **Re-check at Spec Approval.** A score before the spec is a guess. If the spec's size goes over the cap, the batch is split before Planning ends (R1: nothing leaves a batch after Planning without a new spec).
4. **Keep risk out of the number.** Blast radius and risk already decide the Task Way (W2) and the review; folded into size, a small risky change would take room from the batch without making the batch longer.
5. An urgent bug batch is exempt.

The cap and the anchors sit in a metadata block, like the Task limits. Start lower than 20, about 8 (roughly two Milestones), and let S10 move it.

## S9. Writing it into the protocol (agreed: option A, in two batches)

Nothing is written into the protocol until the owner says so. This section decides how, for when he does.

The size: almost every agent doc changes (the Company protocol, decision rights, both tool mechanics files, the agent profiles, the conventions), new roles are added, and the framework directory (A8) is new.

| Option | How | Gain | Cost |
|---|---|---|---|
| A. Build beside, then switch (manager's recommendation) | Write the factory in `jz-software-factory/` in Milestones while today's protocol stays in force; one final pull request points `AGENTS.md` at it and retires the old files | Work never runs on a half-old, half-new protocol; each Milestone is reviewed on its own; the switch is one reversible step | Two protocols exist for a while; a fix to the old one in that time must be copied |
| B. Replace in place, piece by piece | Each Milestone rewrites part of `docs/company-protocol/` | No duplicate | Agents work on a mixed protocol between Milestones; R4's problem, for instructions |

Under A, the writing is itself a batch run by today's protocol: this record is its spec; each Milestone goes through the agent docs review, and RP1's behaviour check where a scenario can be staged. A first Milestone order: the framework skeleton, the templates (A5, A6) and the glossary; Planning and Decomposition with their roles; Delivery (Task, Task Ways, Referee); Release, Feedback, batch branches and the batch cap; the Pit Stop, Repair and skills; then the switch.

Before the switch: the M3 spike (Codex app). The Delivery Stage names are agreed (section DN).

S9 clarified for the owner: `jz-software-factory/` is a directory in this repository, not a separate repository. Until the switch, agents keep working by `docs/company-protocol/`. The switch happens between batches, with no Milestone running, and changes only agent-facing files: `AGENTS.md` and `CLAUDE.md` point at the framework, the agent profiles are updated and the new roles added, Media MCP's Project Choices are filled in, and the old protocol files are retired. Product code is untouched. Reverting that one pull request restores today's protocol. Moving the framework to its own repository later stays possible.

## E1. What an evaluation case is (agreed)

E1, agreed: every Task the factory works becomes a **case**, captured as it is worked, with no extra run.

- **The input:** the Task (its criteria, contract and Way) and the commit it started from.
- **The hidden checks:** the tests that were merged with it, after the Referee and the review. A replay never sees them; they judge its result.
- **The measures of the real run:** quality (hidden checks passed, review findings, Referee rounds), speed (time from brief to merge), cost (tokens and money), and the model of each agent.

Capture starts at the switch, because only then do Tasks have this format. After the first two batches, about 10 cases are picked as a fixed benchmark that every factory change is replayed against; the rest stay as a pool for later.

Where it lives: a case file per Task in the repository, holding numbers and references only, never transcripts or private output.

Open for the experiment design later: how many runs per setting (noise), and whether token counts can be read reliably from both tools (to check before relying on them).

Hidden checks, as explained to the owner: a replay writes its own code and its own tests, so its own tests cannot judge it. It is judged instead by the tests merged in the real run, already approved and never shown to the replay. Contract First keeps those tests usable, because the contract fixes the names and shapes a replay must use.

## Where the session ended (2026-12-05)

All ten subjects are decided. Still open:

- **M3 spike:** can the owner talk to an agent another agent started, in the Codex app. The owner runs it.
- **A4 self-improvement:** deferred by the owner.
- **S10 experiment details:** runs per setting, and whether both tools give reliable token counts (to check before relying on cost numbers).
- **Writing it in (S9):** waits for the owner's go-ahead; then two batches in `jz-software-factory/`, then the switch.

## DN. Delivery Stage names (agreed, 2026-12-05)

The owner agreed the Milestone Flow's eight Stage names from `docs/drafts/machinery-design-2026-12-04.md`: Brief, Research, Build, Harden, Review, Prove, Examine, Close.

"Tester" had come to mean two jobs. Agreed: the blind Tester (B1) works inside Build and keeps the name **Tester**; Harden's role, which finds edge cases after the code exists and does the Proof Walk, is renamed **Edge-case Tester**.

Where the Task Ways act: the Team lead picks each Task's Way in Research, when it cuts the Tasks (W2's signals). Build runs it: Contract First and Test First bring the blind Tester and the Referee into Build; Build then Test leaves the Implementer writing its own tests. Harden, Review and the Stages after are the same for every Way.

## M3 spike result (2026-12-05)

The owner ran the M3 spike and reports a yes: in the Codex app the owner can talk to an agent that another agent started. With the Claude desktop app (verified earlier) and Herdr on the CLI versions, the roles that talk to the owner (the Product Analyst and the Solutions Architect) can be started by the Manager in every tool the owner uses. Nothing in the factory changes.

## S9 go-ahead (2026-12-05)

The owner gave the go-ahead to write the factory in by the S9 plan ("Yes let's start writing the factory"), and later to plan batch 2 ("Yes obviously do"). The plan as approved: batch 1 (TASK-16 to TASK-18, merged), batch 2 (TASK-19 to TASK-21), then the Switch (TASK-22) as a part of its own, whose merge the owner approves. This replaces "waits for the owner's go-ahead" in "Where the session ended".
