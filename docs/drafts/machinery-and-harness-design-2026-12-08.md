# Machinery improvements and the Harness: design record, 8 December 2026

Working record of a design session with the owner. Nothing here is a rule (see [the drafts README](README.md)). Machinery files change only in a Pit Stop's Repair.

## The ask, in the owner's words

"Design and plan the Machinery future improvements + explore ideas and proposals on how to create the Harness, which among other things should serve a Web App that is tailor-made to the factory and shows everything in a modern, ultra-visual way, made to let humans absorb a ton of info naturally via visual UI/UX elements, animations, diagrams, even 3D environments if they help."

## Starting material

- The factory as written: `jz-software-factory/` (five Phases, 13 roles, Pit Stop and Repair in `phases/delivery.md`).
- Earlier design records: `machinery-design-2026-12-04.md`, `jz-software-factory-architecture-2026-12-04.md`.
- Machinery Idea Drafts: DRAFT-1 (slots and presets), DRAFT-2 (lanes and targeted runs), DRAFT-3 (Small Change Path), DRAFT-4 (Step Events, Step Checks, live UI), DRAFT-5 (Local Factory Harness), DRAFT-13 (one-interview black-box factory).
- Evidence: 19 Friction Reports in `docs/machinery-friction-inbox/` (all Open on 8 Dec), and batch v1-shared-service's `manager-decisions.md` (39 decisions) and `agent-costs.md`.

## Friction themes (a reading, not a triage; the first Pit Stop triages)

| Theme | Reports | Example |
|---|---|---|
| The factory assumes the owner's Windows machine; it runs in cloud sessions | 8 | A sub-agent Team lead cannot start agents; Engineer profiles have no shell on Linux; GitHub access narrower than Release needs |
| Owner gates outlive the owner's working rule | 4 | Every deploy, the spec's yes, the Approval Round Limit still go to the owner |
| No coordination channel or shared state between sessions | 2 | The owner carried messages between Product Analyst and Manager |
| Review loops are long and expensive | 2 (+ the batch log) | Spec Review ran 8 Rounds; Form Check ran 9; about 1.7 M sub-agent tokens in Planning alone |
| Tool and plan limits | 3 | Codex Plus window runs out in minutes; `skills-lock.json` rewritten |

## Agenda

Thread 1, Machinery:

1. M1 Cloud-first operating model.
2. M2 The owner's time: gates, an asynchronous decision inbox, DRAFT-13.
3. M3 Cost of review loops.
4. M4 Right-sized runs: DRAFT-3, DRAFT-2.
5. M5 The framework later: DRAFT-1.

Thread 2, the Harness:

1. H1 Instructions and the Harness: how they fit. (Decision D1, open.)
2. H2 Where it runs.
3. H3 The event model: one source of truth (DRAFT-4 and DRAFT-5 merged).
4. H4 Components and boundaries.
5. H5 The Web App: views, visual language, where 3D earns its place. Mockups.
6. H6 Roadmap: the first slice.

## Decisions

| # | Subject | Options | Chosen | Date |
|---|---|---|---|---|
| D1 | How the Harness relates to "instructions, not a harness and config files" | A Observer; B Conductor; C Observer first | Replaced by the reset: no Factory Harness; Herdr + engines are the harness | 8 Dec |
| D2 | Who drives the flow | A an agent; B HQ | A now, B later | 8 Dec |
| D3 | Where the durable state lives | A SQLite on the Pi; B event log in Git; C Turso is the truth; D Git log is the truth, libSQL projection with optional cloud sync | D, with private GitHub repositories | 8 Dec |
| D4 | How factory units map to Herdr | Workspace per Release Batch, Tab per Milestone, Pane per agent; or other | A | 8 Dec |
| D5 | Is `jzf step finish` the only way to commit on a factory branch | Yes, Git hooks refuse other commits; no, a check reports a commit without an event | A | 8 Dec |
| D6 | What the user approves before leaving the first sitting | Nothing; a one-page Product Brief; the full spec | B, the one-page Product Brief | 8 Dec |
| D7 | Where version 1's line is | See the book, chapter 9 | A: two greenfield apps, small and medium | 8 Dec |
| D8 | Which two apps version 1 builds | The owner's two ideas; the co-founder's two | A: two of the owner's unfinished repos, idea only, rebuilt from scratch: cvgen (medium); ai-video-maker proposed as the small one | 8 Dec |
| D9 | What the small app is | ai-video-maker cut to pre-production; ai-video-maker whole; another repo | A: Video Brief Planner, as a personal local app | 8 Dec |
| D10 | How users of a hosted app sign in | Google only; email and password; magic link | A: Google only | 8 Dec |
| D11 | How a local app reaches the user's own AI subscription | App on host + own CLI; all in Docker; API keys only | A, by consequence of D12 | 8 Dec |
| D12 | The small app, replacing D9 | Finish Line; Decision Journal; Subscriptions Watch; Learn Cards | Finish Line, with read-only GitHub API | 8 Dec |
| D13 | Backend shape and framework | Next.js whole; Next.js BFF + Fastify, Hono or Elysia | Next.js BFF + Hono service | 8 Dec |
| D14 | Finish Line hosted, and the local target | Hosted, local target to Later; keep local | A: hosted; local to Later | 8 Dec |

## The owner's reset, 8 December 2026

The owner set the product vision and the constraints. The current factory is treated as a spike and may change completely. The session works as the owner's co-founder.

### Vision

- A product that builds complex JS/TS applications and platforms from predefined options that follow well-known best practices.
- The user makes product decisions only, unless configured otherwise.
- Core tradeoff: more tokens and money, much less attention. Positioning: "If you prefer to spend 5-10x more tokens to get the same (or very close) result as an average senior dev using AI with medium-high attention, this is for you."
- Usage: install the package (globally or in the repo); `init` checks for Claude Code or Codex, asks typical questions (greenfield or brownfield, rigor, technical level), then starts an agent interview (about 15 questions, more for larger or stricter projects) until it is confident; it lists up front what only the user can do (accounts, CLIs, logins); then it works through to the end unless a Blocker Decision surfaces. Goal: one-shot an app that takes a senior dev 2-4 weeks.
- Self-improvement, monitoring and metrics start simple and grow later.

### Constraints

- No Factory Harness of our own. The harness is Herdr plus Claude Code or Codex.
- Runs locally or remotely through Herdr. No desktop apps.
- Easy to set up on a Raspberry Pi 5.
- Factory HQ (working name; the owner offered Factory OS or Factory HQ) holds the factory's state, transitions and data, and serves the Web App.

### Herdr, as checked on 8 December 2026

Version 0.9.5, Apache 2.0, a Linux aarch64 binary is published. A server owns the terminals and agents, and clients attach locally, over SSH or from the mobile app. It has a CLI and a newline-delimited JSON socket API: `agent.start`, `agent.prompt` (with wait), `agent.wait`, `pane.read`, `events.subscribe` (for example `pane.agent_status_changed`). Agent states: idle, working, blocked, done, unknown. Limits: agents stop if the server reboots (supported agents can resume); state detection can say `unknown`.

### First component map (proposal)

| Component | Lives | Responsibility |
|---|---|---|
| Software Product | Its own Git repo (on the Pi or any machine), GitHub remote | The code, plus a small `.factory/` folder with the project's choices |
| Factory package (npm) | Installed globally or in the repo | The Playbook (roles, flow, golden-path options, prompts), the `jzf` CLI, Factory HQ, the Web App bundle |
| Factory HQ | One local process next to Herdr | State machine, SQLite store, event log, transition guards, Herdr adapter, HTTP + WebSocket API, serves the Web App |
| Harness | Herdr server + Claude Code / Codex CLIs | Runs and persists agent sessions; reports agent state |
| Owner | Browser or phone (Web App), Herdr client (interviews) | Product decisions and the Owner Setup List |

Links: agents call HQ through the `jzf` CLI; HQ subscribes to Herdr's socket events; HQ streams to the Web App by WebSocket; HQ reads Git for evidence.

### Decision D2 (open): who drives the flow

- A. An agent drives: a Manager agent in a Herdr pane reads HQ's state and starts the other agents with the Herdr CLI. HQ stores, guards and records.
- B. HQ drives: HQ's state machine starts each Step's agent through Herdr's socket, waits for it, and moves on; agents do all judgement work and report through `jzf`. Herdr stays the only harness.

### Owner's answers, 8 December 2026 (second round)

- **D2: A now, B later.** An agent drives the flow first; HQ-driven dispatch comes later. A Manager is spawned (by code, by the user, or another way) with a Milestone and starts working.
- **The tick is a Step.** When a Step completes, its work is committed and pushed. A Pi reboot reloads the sessions, so only a Pi that dies completely loses work, and then at most one Step.
- **Engines are swappable.** Claude Code and Codex are engines, not assigned to kinds of work. A config file sets the Agent Harness, model and effort per Phase or Stage, never per task. This supersedes the 4 December preference for "instructions, not config files" for this one subject.

### Co-founder notes on those answers

- Term: in the current factory the Manager owns a Release Batch and a Team lead owns a Milestone. A Manager scoped to one Milestone keeps its context small; what picks the next Milestone is a small loop (`jzf next`), which is also the first piece of option B.
- Herdr on reboot: the agent processes stop, the layout returns, and supported agents resume their session. The turn in flight is lost, so each Step must be safe to run again from its last commit.
- A Step that produces no file (a verdict, a decision) still commits a record, or a lost Pi loses it.
- Engine-agnostic means every role runs as its own Herdr agent, not as a sub-agent inside Claude Code or Codex: sub-agents are invisible to Herdr and differ between the two engines.
- Engine config: model names and effort scales differ per harness, so each entry names all three; `jzf doctor` checks them. Proposed resolution: default, then Phase, then Stage, with an optional role override inside a Stage (for example a different engine for the blind Tester than for the Implementer).

### Decision D3 (open): where the durable state lives

- A. SQLite on the Pi is the truth, with a periodic backup.
- B. An append-only event log in Git is the truth, committed with each Step; HQ's SQLite is a cache rebuilt from Git.

### Owner's answers, 8 December 2026 (third round)

- The Manager is spawned with a **Release Batch**, as today (not a Milestone). Team leads own Milestones.
- The Manager and the Team leads are Herdr agent sessions. Engineers may stay sub-agents (co-founder view below).
- The owner asked about Turso (SQLite with cloud sync), or another provider with a generous free tier.

### Co-founder notes, third round

- **Step-level engine config: not recommended.** A Step is done by one role, so a role override inside a Stage already covers it. Dozens of Step entries would sprawl, and mixing engines inside a Stage makes Factory Evaluation's comparisons noisy.
- **Engineers as sub-agents: agreed for now, with two consequences.** A sub-agent runs on its Team lead's harness, so a role override can change the model and effort but not the harness. Herdr cannot see sub-agents, so the Web App sees them only through hooks that call `jzf` (Claude Code has sub-agent hooks; Codex is to be checked). An Engineer moves to a Herdr pane when a cross-harness override is wanted.
- **Turso:** libSQL works as a local SQLite file with no account, and syncs to Turso Cloud when switched on (embedded replicas; Turso now points new projects to Turso Sync). It moves the data off the Pi and lets a hosted Web App read it while the Pi is off. It does not make a Step's Git commit and its state write one atomic act: two systems can disagree after a crash. Free-plan limits were not confirmed from an official page.

### Owner's answers, 8 December 2026 (fourth round)

- **Engineers run as Herdr panes**, like the Manager and the Team leads. Reliable, near-real-time visibility of the factory is very important.
- **D3: option D, with private GitHub repositories.** Git holds the event log, written with each Step's commit; HQ's libSQL file is a projection rebuilt from Git; Turso (or another provider) sync is an optional switch. Private repositories remove the concern about events in a public repo.

### Consequences

- Herdr's hierarchy is Workspace, then Tab, then Pane (Herdr's word is pane).
- Every agent is visible to Herdr, so HQ gets observed agent states (`pane.agent_status_changed`) for all of them; cross-harness role overrides now work for Engineers too.
- A Team lead starts an Engineer with `herdr agent start`, waits with `herdr agent wait`, and reads the Engineer's report from a file the Engineer writes, not from the pane's text.
- Three event sources feed HQ: Herdr socket events (observed agent state), `jzf` calls (claimed factory events: Step started or finished, verdicts, decisions), and engine hooks (observed tool calls, optional).
- Private repositories on a free GitHub plan have a monthly Actions minutes allowance; CI-heavy batches may reach it.
- A Pi 5 runs several agent CLIs at once; builds and test runs are the heavier load. Memory size matters (8 GB or more).

### Decision D4 (open): how factory units map to Herdr

Proposed: one Workspace per Release Batch (its directory is the repo), one Tab for the Manager, one Tab per running Milestone (its Team lead and Engineers), one Pane per agent, each Engineer's Pane in its Task's worktree.

### Owner's answers, 8 December 2026 (fifth round)

- **Product repositories: both public and private are to be supported; the first version supports private only.** (Corrects the fourth round.)
- **D4: A.** One Workspace per Release Batch, a Manager Tab, one Tab per running Milestone, one Pane per agent.
- Question: can agents be made to report to Factory HQ, instead of trusting them to remember?

### Making agents report: four layers (proposal)

1. **Need.** The `jzf` CLI is how an agent gets its work: `jzf step start` returns the Step's brief, `jzf step finish` returns what comes next. An agent that skips it has nothing to do.
2. **One commit path.** `jzf step finish` writes the event, commits and pushes in one act; a Git hook refuses a plain commit or push on a factory branch. The durable record cannot exist without the event.
3. **Engine gate.** A Claude Code Stop hook refuses to let the agent end its turn while its Step is started and not finished, and tells it the command to run (with a retry cap). Codex: to be checked.
4. **Watchdog.** HQ sees, through Herdr, a pane go idle or done with no `jzf step finish`. It prompts that agent once through Herdr, then marks it red in the Web App. Works for any engine.

Limit: an agent with a shell can still fake a claimed event; observed signals (Herdr state, hooks, Git) are the cross-check.

### Decision D5: `jzf step finish` is the only way to commit on a factory branch (A, 8 Dec)

### The book

From the sixth round on, the agreed design is kept as a mini book in [jz-factory-book/](jz-factory-book/README.md): one Markdown chapter per subject, a decisions table and a glossary, written so an agent can turn it into videos, HTML pages or slides. This record keeps the conversation; the book keeps the current state.

### Sixth round, 8 December 2026

The owner asked the co-founder to be strict about version 1: they tend to leave projects half finished and to put too much into version 1. Rule agreed: an idea not needed for version 1 waits until version 1 has been built and tested on at least 2 apps. The owner also: added web research to the interview; proposed a Reflect Phase before Release (for version 1.1); accepted the walking skeleton; proposed supported providers by default with recorded quirks, and a standard way to record them (self-improvement, after version 1); proposed three modes for Product Questions (defaults; notify by Pushover and wait about 20 minutes; strict); chose D6 = B; asked that the user be told to expect a second sitting during the walking skeleton, predicted from the agents' notes on each provider. All of it is in the book, chapters 8 and 9.

### Seventh round, 8 December 2026

D14 = A. The owner's target: real projects that can earn income; 10 to 20 times faster than working alone, 3 to 5 (ideally 5) times faster than with Claude Code and skills at the monitor; the owner's role is product owner, not developer. The owner then withdrew a set of ideas about the interview (its length, manner and an owner profile), because they would make the system more rigid: the factory's Phases, states, roles, skills and the interview are discussed later, when the time is right. Not recorded in the book.

### Eighth round, 8 December 2026: realignment

The owner asked what the session's objective was. The two threads were recalled (Machinery; Harness and Web App); the golden path and test apps were a detour needed for version 1's finish line; the Web App was untouched. The owner brought the factory's own design (Phases, states, roles, skills) back into scope, and chose to design it before the Web App (the Web App shows what it designs). Phases: chapter 11 of the book, D15 open.

| D15 | The Phases | New map (Discovery, Planning with Decomposition inside, Delivery, Release, Feedback; Repair outside product runs); old five without owner gates | Open | |

D15 = A. The owner redesigned the Pit Stop: every agent writes findings to the friction inbox when its job ends; the Manager triages the inbox at a Release boundary and forwards findings as GitHub issues to the factory's repository, or drops them; the factory's repository is built the traditional way (an agent, context files, skills), not with the factory. D16 open: whether the Manager files the issues itself.

D16 = A. States: chapter 12, D17 open (may HQ wake agents after a usage window or reboot).

D17 = A. Roles: chapter 13, D18 open (ten roles: Product Analyst becomes Interviewer, Solutions Architect becomes Architect, Release Engineer and Polisher removed).

D18 = A. Know-how: chapter 14, D19 open (a context pack per Step, assembled by HQ, or engine discovery).

D19 = A. Delivery flow: chapter 15, D20 open (five Stages, machine Steps).

D20 = B (keep the Manager's Task Examination). D21: the owner proposed that every check records its findings to HQ, so analytics can show which checks pay for their tokens.

The other Phases' Stages: chapter 16, D22 open.

D22 = A. The owner asked whether design and brainstorming (Discovery) can run from the Claude app on a phone, Claude only, in version 1: they think better while walking, and find the Claude apps better than the CLIs for brainstorming. D23 open.

D23 = A. The Web App: chapter 17, D24 open (reaching it from a phone).

D24 = A (Tailscale). Mockup of Pulse and Needs you published as a private Design canvas.

Decisions and Findings and costs screens described in chapter 17 (not drawn). Roadmap: chapter 18, D25 open.

D26 = A: Vercel replaces Netlify (first-class Next.js; Hobby for test apps, Pro once an app earns money). Applied across the book.

D25 = A (risk first). The book's README now carries the status, the open items and how to resume. The session's design work is complete in outline.
