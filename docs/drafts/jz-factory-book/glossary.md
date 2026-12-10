# Glossary

Each term once, grouped by subject and alphabetical within each group. (kept) marks a term from the first factory that keeps its meaning. The World column says where a term lives: 🏭 the Factory Floor (how the factory builds projects) or 🏗️ the Shipyard (how the factory itself is built). [The factory in one picture](01-vision.md#the-factory-in-one-picture) introduces the main terms on one page.

## People and worlds

| Term | Meaning | World |
|---|---|---|
| Co-founder | The stance the owner asked of the design agent: a partner who challenges ideas and says no to scope, not an assistant | 🏗️ |
| Company Protocol | The factory's own roles on the Factory Floor, organised like a company: Interviewer, Architect, Manager, Team lead, Engineers, what each may do and the separations between them ([chapter 13](13-roles.md)). Its own folder, `protocols/company/` (D64). Against the Playbook: the brigade versus the recipe book | 🏭 |
| Factory Floor | How the factory builds and maintains projects: HQ, the Phases, the Company Protocol, the products' runs | 🏭 |
| First factory | The JZ Software Factory the owner runs today, inside the Media MCP repository (5 Phases, about 85 Steps, 13 roles); this book designs its successor | 🏭🏗️ |
| Owner | The person who runs the factory: their Pi, their subscription, their product decisions. In version 1, the only person the factory serves | 🏭 |
| Pit Stop | The first factory's pause point where the owner reviews the friction report; the owner answered "yes to all", which led to the Review stack | 🏭 |
| Shipyard | How the factory itself is built and maintained: the Pirates protocol, the roadmap, the bootstrap, the spikes | 🏗️ |
| User | Someone who uses a product the factory built, such as a person signing in to Finish Line. In [chapter 1](01-vision.md)'s Vision, anyone the factory could serve | 🏭 |

## Units of work

| Term | Meaning | World |
|---|---|---|
| Agent Step, Machine Step | A Step an agent does with a context pack; a Step HQ does deterministically, when an agent asks through `hq` or its turn comes (checks, merge, cleanup, records) | 🏭 |
| Approved Spec, Milestone Map (kept) | Planning's outputs: the spec the Manager approved, and the Milestones in order with the spec sections each delivers | 🏭 |
| Fix Milestone | A Milestone the Manager opens in the batch when its Release fails, or from an owner fix request in the latest released batch (D56); the Release then runs again (roll forward) | 🏭 |
| Milestone (kept) | A slice of a Release Batch with one branch and one pull request, owned by a Team lead | 🏭 |
| Phase | One of the four big parts of a project's flow: Discovery, Planning, Delivery, Release ([chapter 11](11-phases.md)) | 🏭 |
| Release Batch (kept) | The part of the Approved Spec taken to a live version together. A Manager is started with each; the first at Brief approval, with Planning | 🏭 |
| Round | One pass of a repeating Stage or Step, such as a Review Round or a Refereeing Round | 🏭 |
| Stage | A part of a Phase, made of Steps ([chapters 15](15-delivery-flow.md) and [16](16-other-phases-flow.md)) | 🏭 |
| Step (kept) | The smallest unit of the flow, and the factory's tick: each finished Step is one commit and push | 🏭 |
| Step instance | One run of a Step: its name, where it sits (Phase, Stage, Milestone, Task) and its attempt number; a repeating Step makes a new instance each time | 🏭 |
| Task (kept) | A piece of a Milestone that one Engineer finishes and proves alone | 🏭 |
| Task rules | The limits a Task cut must meet: how many Tasks, the criteria per Task, a proof named for each criterion | 🏭 |
| Task Way (kept) | How a Task is built. Version 1 has one: Contract First (the contract first, then tests and code written against it) | 🏭 |
| Walking skeleton | The first Release Batch: the thinnest version that deploys end to end | 🏭 |
| Work Request (kept) | A request for new or changed behaviour after a release; it comes with the Feedback Phase, after version 1 | 🏭 |

## Roles

| Term | Meaning | World |
|---|---|---|
| Architect | Writes the spec on the golden path, and cuts the Release Batches and the Milestone Map (Planning) | 🏭 |
| Edge-case Tester | Finds untested behaviour in a finished Milestone, adds the tests, writes the Proof Walk | 🏭 |
| Engineer (kept) | Any role that works on one Task or Milestone under a Team lead: Implementer, Tester, Referee, Edge-case Tester | 🏭 |
| Implementer | Writes one Task's contract and code | 🏭 |
| Interviewer | Runs Discovery with the owner: the interview, the Product Brief, the Owner Setup List | 🏭 |
| Manager (kept) | Runs one Release Batch: starts Team leads, decides up to Blockers, keeps the decision log, runs the Release | 🏭 |
| Referee | Joins one Task's code and tests, runs them, and says whose side a failure is on | 🏭 |
| Reviewer | One fresh, independent review, started anew for each Round | 🏭 |
| Team lead (kept) | Owns one Milestone, from Task Cutting to its pull request | 🏭 |
| Tester | Writes one Task's tests from its criteria, without seeing the code | 🏭 |

## The flow

| Term | Meaning | World |
|---|---|---|
| Ambition | An Init answer (hobby, side project, business) that sets the interview's depth | 🏭 |
| Autopilot, Ask first | The autonomy setting, asked at init. Autopilot: Product Questions take their default and the Release deploys without asking. Ask first: Product Questions wait for the owner, and each production deploy needs the owner's Deploy Approval. Version 1 records the answer and always runs in Autopilot | 🏭 |
| Blocker Decision | A decision only the owner can take and without which the work cannot go on | 🏭 |
| Brief Approval | The owner's yes to the Product Brief, given to HQ (`jzf brief approve` or Needs you); HQ then starts the Architect and the first Manager ([chapter 8](08-lifecycle.md#brief-approval)) | 🏭 |
| Budget cap | An Init answer: US dollars per Release Batch, at API-equivalent prices; recorded and shown beside the cost, not enforced in version 1 | 🏭 |
| Completeness loop | The part of the interview where the agent proposes what else the chosen features need to work reliably | 🏭 |
| Context bank (kept) | What the Team lead keeps about its Milestone, so Engineers get context packs without rereading everything | 🏭 |
| Context pack | What `hq step start` returns: the role's file, the Step's instructions, at most one skill, the golden-path guides it needs, and its inputs | 🏭 |
| Decision log | The Manager's record of every decision it took, with its reason; part of the work records | 🏭 |
| Deploy Approval | In Ask first mode, the owner's yes before a production deploy (after version 1) | 🏭 |
| Escalation | A Team lead's request for the Manager's decision on a Step, through `hq escalate`; the Manager waits for it ([chapter 12](12-states.md)) | 🏭 |
| Examination | A role's check of another's work before it goes on: the Manager's Spec, Map and Task Examinations and its final Examination of a Milestone's evidence and diff; the Team lead's Contract Examination | 🏭 |
| Finding record | One finding a check or review records to HQ with `hq finding`; each check also closes with its count, zero included | 🏭 |
| First sitting | The owner's session in Discovery: Init, the interview, the brief, the setup list | 🏭 |
| Friction Report (kept) | One finding about the factory itself, written by any agent when its job ends, into the friction inbox | 🏭 |
| Friction Triage | The Manager's pass over the friction inbox at the end of each Release; its recommendations become Review-stack cards | 🏭 |
| Full Verification | The machine Step at a Milestone's Close that runs every test on CI against the final commit, and lists any change to tests, test configs or dependencies | 🏭 |
| Init Questions | The six questions `jzf init` asks: name, ambition, rigor, technical level, autonomy, budget cap ([chapter 8](08-lifecycle.md)) | 🏭 |
| Interview Round | One topic of the Discovery interview, committed when it ends, so a long interview can stop and resume | 🏭 |
| Measurement record | The work record the Release Report commits per batch: calendar time, allowance, cost, every owner touch and how long it took | 🏭 |
| Next Batch Step | The Release's last Step: it runs `hq next`, which starts the next planned batch's Manager | 🏭 |
| Open Findings Decision | The deciding role's call when a review or examination loop reaches its Round limit with findings still open: the Interviewer for the Brief Review, the Architect for its own reviews (examined by the Manager), the Manager in Delivery and for Planning's examinations ([chapter 12](12-states.md#how-a-step-moves-on-d58)) | 🏭 |
| Outcome | How a Step ended, named in `hq step finish --outcome` (for example `green`, `red-tester`, `approve`, `reject <step>`); HQ derives the next Step from it ([chapter 12](12-states.md)) | 🏭 |
| Owner Setup List | Everything only the owner can do (accounts, CLIs, logins, payment), gathered up front and verified | 🏭 |
| Plan Merge | Planning's last Step: the Manager's `hq pr merge` of `plan` into `main`, one of the two ways `main` moves (D53) | 🏭 |
| Pre-launch Check | The Manager's Release Step before the deploy: environment variables and secrets present by name, migrations, provider settings | 🏭 |
| Product Brief | One page the owner approves at the end of the first sitting: who it is for, the features, what is out, the first release | 🏭 |
| Project finished | The state HQ sets when Next Batch finds no planned batch: the control container stops, its login slot is freed, and another project may start ([chapter 16](16-other-phases-flow.md#when-the-project-is-finished)) | 🏭 |
| Product Question | A product choice met during unattended work; the agent picks a default, logs it, and goes on; the owner can change it later | 🏭 |
| Proof Walk (kept) | A script that uses the real feature once per acceptance criterion, shown able to fail | 🏭 |
| Records | The machine Step at a Milestone's Close: HQ writes the Milestone report and results from its events, and the Git keeper commits them onto `batch/<name>` (D59) | 🏭 |
| Refereeing | The Build Step where the Referee joins a Task's code and tests and runs them, Round by Round until green | 🏭 |
| Reflect | (After version 1.) A Phase before Release that compares the owner's wish, the plan and what was built, with fresh eyes | 🏭 |
| Resume pack | What `hq status --mine` returns to a standing role after a restart: its open work, built from the work records, the context bank and the decision log | 🏭 |
| Rigor | An Init answer (light, standard, strict) that sets the Review Round limit | 🏭 |
| Roll forward | After a failed Release, fix it with a fix Milestone and release again, instead of rolling back | 🏭 |
| Second sitting | A short session with the owner during the walking skeleton, for the blockers deploying surfaces | 🏭 |
| Slicing | Planning's Stage that cuts the spec into Release Batches and Milestones, the walking skeleton first | 🏭 |
| Smoke Proof Walk | The Proof Walk run on CI against the live version after a deploy | 🏭 |
| Spec Readiness checklist | The items the Discovery interview must fill before work starts; replaces an agent's "I'm confident" | 🏭 |
| Technical level | An Init answer (none, some, developer) that sets how the Interviewer words things | 🏭 |

## Golden path and products

| Term | Meaning | World |
|---|---|---|
| BFF | Backend for the frontend: Next.js renders pages and calls the service, with no business logic of its own | 🏭 |
| Golden path | The one predefined, proven set of technical options the factory uses for a kind of product | 🏭 |
| Golden-path guides | The template, conventions per provider slot and Provider Notes the factory package ships ([chapter 14](14-know-how.md)) | 🏭 |
| Project template | The golden path's starting repository, shipped in the package; `jzf init` creates each product's repository from it | 🏭 |
| Provider Notes | A file per supported provider: how it works, its settings, its quirks, kept so the next project meets no surprise | 🏭 |
| Provider slot | A kind of service the golden path fills with one provider: host, database, sign-in, LLM. A feature that needs a slot the golden path lacks (email, payments) is out of version 1 | 🏭 |
| Release target | Where an app runs once released. Version 1 has one: hosted (Vercel + Neon) | 🏭 |

## The machine

| Term | Meaning | World |
|---|---|---|
| Active project | The one project version 1 runs at a time; `jzf init` refuses while another is active, until it is finished or abandoned | 🏭 |
| Admission | HQ's check before starting a container or an agent: static caps, a free login slot, enough disk, the host checks; it refuses rather than queues | 🏭 |
| Agent Harness | The program that runs a model as an agent: Claude Code (Codex after version 1) | 🏭 |
| Batch pins | The factory package version, worker image digest and Claude Code version a Release Batch records; upgrades apply at Milestone boundaries | 🏭 |
| Batch's branch | The branch `batch/<name>` a Release Batch's Milestones merge into; it merges into `main` at Release | 🏭 |
| Bundle | A single file holding a Step's commit, made by `git bundle` in the container and passed through the mailbox; the Git keeper pushes from it, so no workspace is ever mounted outside its container | 🏭 |
| Dead-man check | An external heartbeat service HQ pings every 5 minutes; it alerts the owner after 30 minutes of silence, when HQ itself cannot | 🏭 |
| Doppler | The cloud vault holding the factory's own secrets, read by HQ only; each product's secrets live in its Vercel project | 🏭 |
| Engine | An Agent Harness with a model and an effort, as set in `.factory/engines.yaml` | 🏭 |
| Event log | `.factory/events/<step-instance>.jsonl` in the product repository: the work records, the durable truth about the work | 🏭 |
| Factory HQ | Also called the dispatcher. The trusted service on the Pi's host, not an AI: it holds the run's state, controls Docker, enforces the limits and serves the Web App | 🏭 |
| Git keeper | The one trusted container that talks Git with GitHub: it holds the mirrors and HQ's GitHub tokens, fetches for `hq sync`, and pushes a finished Step's exact commit from its bundle | 🏭 |
| Headless token | A long-lived Claude Code subscription token made with `claude setup-token`, for unattended use: two containers can read it at once with no refresh race. Kept in Doppler and handed to containers through memory only; spike S1 tests it beside the login slots (D54, [chapter 4](04-running-agents.md)) | 🏭 |
| Herdr | The terminal workspace manager that runs and keeps agent sessions alive, and reports their state | 🏭 |
| Host socket | The Unix socket through which the owner's commands on the Pi's host (`jzf init`, `pause`, `brief approve` and others) reach HQ; HQ checks the caller's user, and no container can reach it ([chapter 6](06-reporting-and-enforcement.md)) | 🏭 |
| `hq` | The agents' command-line tool, installed only in the worker image: the Step verbs (`step start`, `finish`, `wait`, `fail`, `skip`), `wait --for`, the starts, `sync`, `pr`, `ci`, `deploy wait`, `secret check`, `blocker`, `card`, `default`, `friction`, `escalate`, `finding`, `next` and the rest of [chapter 6](06-reporting-and-enforcement.md)'s requests. It reaches HQ through the mailbox and contains none of the owner's commands (D63) | 🏭 |
| `hq next` | Starts the next planned Release Batch's Manager; refuses while another batch still has Steps open (the calling batch's own Next Batch Step does not count) | 🏭 |
| `jzf` | The owner's command-line tool, on the Pi's host only: `init`, `pause`, `resume`, `abandon`, `brief approve`, `secret set`, `setup verify`, `upgrade`, `away`, `report`, `status`, `doctor`, `adopt`. It reaches HQ through the host socket (D63) | 🏭 |
| `jzf adopt <repo>` | Re-registers a project with a freshly installed HQ, rebuilding its records from Git ([chapter 5](05-state-and-durability.md)) | 🏭 |
| `jzf away --until <date>` | Before a trip: lists what will expire or reset by then, and quiets the daily Blocker reminders ([chapter 12](12-states.md)) | 🏭 |
| `jzf upgrade` | Installs a new factory version: pauses the run, lets running Steps finish, restarts HQ, reconciles and resumes ([chapter 14](14-know-how.md)) | 🏭 |
| Login slot | A persistent volume holding one Claude Code login's credential file and nothing else, logged in once at Pi setup and tied to one kind of container; two for the whole Pi ([chapter 4](04-running-agents.md)) | 🏭 |
| Mailbox | A container's `/exchange` folders: `out/`, where `hq` writes requests to HQ, and `in/`, read-only in the container, where HQ writes replies | 🏭 |
| Mirror | The Git keeper's trusted bare copy of a product repository, the read-only `origin` of every container of that project | 🏭 |
| Pause, resume, abandon | The owner's controls ([chapter 12](12-states.md)): `jzf pause` stops new Step starts, `jzf resume` wakes them, a quiet schedule pauses at set times, `jzf abandon` stops a batch or project for good and frees its login slots, keeping every branch and record | 🏭 |
| Playbook | What the roles do, Step by Step: Phases, Stages, Steps, briefs, predefined options, prompts. Its own folder, `playbooks/default/`, naming the protocol it runs on (D64). Against the Company Protocol: the recipe book versus the brigade | 🏭 |
| Runtime event | An event about what the machine is doing (containers, starts, limits, logins, CI runs), held in HQ's SQLite on the Pi for 30 days, never exported | 🏭 |
| Silent | A health flag: Herdr shows the agent idle, but its Step never ran `hq step finish` ([chapter 12](12-states.md)) | 🏭 |
| Slow | A health flag: a Step running far past its usual time ([chapter 12](12-states.md)) | 🏭 |
| Stop hook | A Claude Code hook that runs when an agent tries to end its turn; the factory's will not let it end while its Step is open | 🏭 |
| Stuck | `waiting: owner (stuck)`: a run that stalls with no Step waiting on the owner (starts refused for a host reason, the same Task failing its Refereeing loop three times, a Release failing twice, nothing finished for hours); one Pushover with HQ's summary. Not the same as a slow Step | 🏭 |
| Tailnet | The owner's private Tailscale network: the Pi and the owner's devices | 🏭 |
| Tailscale | The private network through which the owner's phone reaches the Web App | 🏭 |
| Tailscale Serve | Tailscale's way of publishing HQ on the tailnet with HTTPS, adding the caller's identity header | 🏭 |
| Watchdog | HQ's check for silent or slow agents: it prompts once, then marks the agent red ([chapter 6](06-reporting-and-enforcement.md)) | 🏭 |
| Work record | An event about what the work produced (a Step started or finished, with its tokens and cost; a verdict, a decision, a finding), committed with the Step's work in the product's repository | 🏭 |
| Worker container | A Docker container on the Pi, from the pinned worker image, with its own Herdr, clone, login slot and mailbox. Two kinds: one 🧠 control container per project (Interviewer, Architect, Manager) and one 🔨 work container per Milestone (Team lead and Engineers) | 🏭 |
| Worker image | The one pinned Docker image every worker container starts from: Herdr, Claude Code, Node, pnpm, Git and the factory package | 🏭 |
| Worktree per Tab | Each Herdr Tab works in its own git worktree for its branch, so agents in one container never commit each other's files (D59) | 🏭 |
| Workspace, Tab, Pane | Herdr's three levels. Inside a worker container, a Tab per Phase, Release Batch (the Manager's) or Milestone, and one Pane per agent | 🏭 |

## The Web App and notifications

| Term | Meaning | World |
|---|---|---|
| Card Group | A few Review-stack cards under one header, splitting one big decision so it reads as one subject | 🏭 |
| Needs you | The Web App's view of everything waiting on the owner: Blockers, Product Questions answered by default, setup items, Before you go, the Review stack | 🏭 |
| Owner fix request | The owner's **Something's wrong** on Needs you or the It's-live Pushover. The Manager turns it into a fix Milestone, or a Blocker if it changes the product; after the walking skeleton, the next batch waits up to 24 hours for it (D56, [chapter 16](16-other-phases-flow.md)) | 🏭 |
| Pulse | The Web App's first view: the run's state in one word and colour, the current Phase, progress per batch, cost, and the Since you last looked card | 🏭 |
| Pushover | The notification service that tells the owner when they are needed, or a release is live | 🏭 |
| Review stack | Swipe cards in Needs you for what the owner should see but need not answer now: friction recommendations and hard-to-undo Manager decisions; right accepts, left rejects; a tap opens details | 🏭 |
| Run map | The Web App's view of where the run is: Release Batch → Milestones → Tasks → Steps as bead tracks, coloured by state | 🏭 |
| Since you last looked | The card at the top of Pulse that HQ builds from its records, with no tokens: what was merged, decided, defaulted, failed and spent since the owner's last visit, and what comes next | 🏭 |
| Story | A short, visual, top-down explanation of what happened and why, built from records; designed after version 1 ([chapter 17](17-web-app.md)) | 🏭🏗️ |
| Story entry | A few lines written when a Task or slice of the factory's own build finishes: what was done, why, and how it connects; the raw material of the Story | 🏭🏗️ |
| Web App | The visual, live view of the factory, served by Factory HQ | 🏭 |

## The Shipyard

| Term | Meaning | World |
|---|---|---|
| Blueprint | The owner's Raspberry Pi infrastructure research, merged into this book on 9 December 2026 ([sources/](sources/pi-infrastructure-blueprint-2026-12-09.md)) | 🏗️ |
| Gate | A spike from the Pi research that must pass before the slice depending on it runs agents unattended; listed in the spike register ([chapter 21](21-spikes.md)) | 🏗️ |
| Golden Example | A known, existing open-source app, adapted to the golden path and hidden from the factory. The factory builds it from a vague idea, and the result is scored against the real app: the tuning target of slices 5 to 7 and the repeatable benchmark ([chapter 18](18-roadmap.md#the-golden-example-d57)) | 🏗️ |
| Pirates protocol | The owner's own delivery system, used to build the factory's repository: a First Mate (the default agent the owner talks to, renewed by a successor after 3 to 5 compactions) starts Captains (isolated agents in Herdr Tabs), each running a Program (work bigger than a session, with its own Backlog.md, state and decisions) | 🏗️ |
| Slice | One step of the build roadmap ([chapter 18](18-roadmap.md)), slices 0 to 9, each ending with a demo | 🏗️ |
| Spike | A small, bounded experiment that answers one unknown only the real machine can; listed in the spike register ([chapter 21](21-spikes.md)) | 🏗️ |
| Tracer bullet | Slice 0: one thin path through the whole Pi infrastructure, with no factory logic, to test the spikes that could change the architecture ([chapter 19](19-bootstrap.md)) | 🏗️ |
| Weekly allowance (WA) | One week of the owner's Claude plan in agent usage; the unit of a slice's agent budget ([chapter 18](18-roadmap.md)) | 🏗️ |
