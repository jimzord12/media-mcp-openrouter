# Glossary

Each term once. Terms from the first factory that keep their meaning are marked (kept). The World column says where a term lives: 🏭 the Factory Floor (how the factory builds projects) or 🏗️ the Shipyard (how the factory itself is built) (D46).

| Term | Meaning | World |
|---|---|---|
| Factory Floor | How the factory builds and maintains projects: HQ, the Phases, the Company Protocol, the products' runs (D46) | 🏭 |
| Shipyard | How the factory itself is built and maintained: the Pirates protocol, the roadmap, the bootstrap, the spikes (D46) | 🏗️ |
| Company Protocol | The factory's own roles on the Factory Floor, organised like a company: Interviewer, Architect, Manager, Team lead, Engineers (chapter 13) (D46) | 🏭 |
| Spike | A small, bounded experiment that answers one unknown only the real machine can; listed in the spike register (chapter 21, D45) | 🏗️ |
| Agent Harness | The program that runs a model as an agent: Claude Code or Codex | 🏭 |
| Engine | An Agent Harness with a model and an effort, as set in `.factory/engines.yaml` | 🏭 |
| Herdr | The terminal workspace manager that runs and keeps agent sessions alive, and reports their state | 🏭 |
| Workspace, Tab, Pane | Herdr's three levels. Here they live inside worker containers: the control container holds the Discovery, Planning and each batch's Manager Tabs, a Milestone's work container its Tab; one Pane per agent | 🏭 |
| Worker container | A Docker container on the Pi, from one pinned image, with its own Herdr, clone, login and `/exchange` mailbox: two kinds (D44): one control container per project (`<project>-control`: Interviewer, Architect, Manager) and one work container per Milestone (Team lead and Engineers) (D27) | 🏭 |
| Review stack | Swipe cards in the Web App's Needs you for what the owner should see but need not answer now: friction recommendations and hard-to-undo Manager decisions; right accepts, left rejects; a tap opens details (D43) | 🏭 |
| Card Group | A few Review-stack cards under one header, splitting one big decision so it reads as one subject (D43) | 🏭 |
| Login slot | A persistent volume holding one Claude Code login's credential file and nothing else, logged in once by the owner and tied to one kind of container; two for the whole Pi (D51); HQ mounts a free one into each new container, never one into two live containers (chapter 4, D49) | 🏭 |
| Mirror | The Git keeper's trusted bare copy of a product repository, the read-only `origin` of every container of that project (D38) | 🏭 |
| Mailbox | A container's `/exchange` folders: `out/`, where `jzf` writes requests to HQ, and `in/`, read-only in the container, where HQ writes replies (D31, D47) | 🏭 |
| Bundle | A single file holding a Step's commit, made by `git bundle` in the container and passed through the mailbox; the Git keeper pushes from it, so no workspace is ever mounted outside its container (D47) | 🏭 |
| Git keeper | The one trusted container that does the factory's Git traffic with GitHub: it holds the mirrors and HQ's GitHub tokens, fetches for `jzf sync`, and pushes a finished Step's exact commit from its bundle (D32, D38, D40, D47). Replaced the per-push pusher container | 🏭 |
| Factory HQ | Also called the dispatcher. The trusted service on the Pi's host that holds the factory's state, transitions and data, controls Docker (starting containers and agents when asked and allowed), pushes Steps, and serves the Web App | 🏭 |
| Work record | An event about what the work produced (a Step started or finished, with its tokens and cost; a verdict, a decision, a finding), committed with the Step's work in the product's repository (D30) | 🏭 |
| Runtime event | An event about what the machine is doing (containers, starts, limits, logins, CI runs), held in HQ's SQLite on the Pi for 30 days, never exported (D30, D40) | 🏭 |
| Story entry | A few lines written when a Task or slice of the factory's own build finishes: what was done, why, and how it connects; the raw material of the Story (chapter 17). Not part of the product flow in version 1 | 🏭🏗️ |
| Tracer bullet | Slice 0: one thin path through the whole Pi infrastructure, with no factory logic, to test the gates that could change the architecture (D28, chapter 19) | 🏗️ |
| Slice | One step of the build roadmap (chapter 18), slices 0 to 9, each ending with a demo | 🏗️ |
| Weekly allowance (WA) | One week of the owner's Claude plan in agent usage; the unit of a slice's agent budget (D29, chapter 18) | 🏗️ |
| Gate | A test from the Pi research (G0 to G11) that must pass before the slice depending on it runs agents unattended (chapter 20) | 🏗️ |
| Admission | HQ's check before starting a container or an agent: static caps, a free login slot, enough disk; it refuses rather than queues (chapter 4, D40) | 🏭 |
| Doppler | The cloud vault holding the factory's own secrets, read by HQ only; each product's secrets live in its Vercel project (D35, D40) | 🏭 |
| Tailscale Serve | Tailscale's way of publishing HQ on the owner's private network with HTTPS, adding the caller's identity header (D33) | 🏭 |
| Pirates protocol | The owner's own delivery system, used to build the factory's repository (D36): a First Mate (the default agent the owner talks to, renewed by a successor after 3 to 5 compactions) starts Captains (isolated agents in Herdr Tabs), each running a Program (work bigger than a session, with its own Backlog.md, state and decisions). Not part of the factory's product flow | 🏗️ |
| Web App | The visual, live view of the factory, served by Factory HQ | 🏭 |
| `jzf` | The factory's command-line tool, used by people and agents | 🏭 |
| Playbook | The factory's methodology inside the package: roles, flow, predefined options, prompts | 🏭 |
| Event log | `.factory/events/<step-instance>.jsonl` in the product repo: the work records, the durable truth about the work (D30). What the machine did lives in HQ's SQLite on the Pi | 🏭 |
| Release Batch (kept) | The part of the Approved Spec taken to a live version together. A Manager is started with one; the first Manager is started at Brief approval, with Planning and the first batch | 🏭 |
| Milestone (kept) | A slice of a Release Batch with one branch and one pull request, owned by a Team lead | 🏭 |
| Task (kept) | A piece of a Milestone that one Engineer finishes and proves alone | 🏭 |
| Step (kept) | The smallest unit of the flow, and the factory's tick: each finished Step is one commit and push | 🏭 |
| Manager, Team lead, Engineer (kept) | The three levels of agents in Delivery (the Manager also runs the Release, D44), beside the Interviewer and the Architect. Engineers are the Implementer, Tester, Referee and the others | 🏭 |
| Owner Setup List | Everything only the owner can do (accounts, CLIs, logins, payment), gathered up front | 🏭 |
| Blocker Decision | A decision only the owner can take and without which the work cannot go on | 🏭 |
| Golden path | The one predefined, proven set of technical options the factory uses for a kind of product | 🏭 |
| Spec Readiness checklist | The items the Discovery Interview must fill before work starts; replaces an agent's "I'm confident" | 🏭 |
| Completeness loop | The part of the interview where the agent proposes what else the chosen features need to work reliably | 🏭 |
| Product Brief | One page the owner approves at the end of the first sitting: who it is for, the features, what is out, the first release | 🏭 |
| Product Question | A product choice met during unattended work; the agent picks a default, logs it, and goes on; the owner answers later | 🏭 |
| Walking skeleton | The first Release Batch: the thinnest version that deploys end to end | 🏭 |
| Provider Notes | A file per supported provider (host, database, and so on): how it works, its settings, its quirks, kept so the next project meets no surprise | 🏭 |
| Second sitting | A short session with the owner during the walking skeleton, for the blockers deploying surfaces | 🏭 |
| Reflect | (After version 1.) A Phase before Release that compares the owner's wish, the plan and what was built, with fresh eyes | 🏭 |
| Autopilot, Ask first | The autonomy setting, asked at init; version 1 records it as context and always runs in Autopilot (D42). Autopilot: Product Questions take their default and the Release deploys without asking. Ask first: Product Questions wait for the owner, and each production deploy needs the owner's Deploy Approval | 🏭 |
| Release target | Where an app runs once released. Version 1 has one: hosted (Vercel + Neon). Local comes later | 🏭 |
| BFF | Backend for the frontend: Next.js renders pages and calls the service, with no business logic of its own | 🏭 |
| Friction Report (kept) | One finding about the factory itself, written by any agent when its job ends | 🏭 |
| Friction Triage | The Manager's pass over the friction inbox at the end of each Release: forward to the factory's repository as GitHub issues, or drop with a reason | 🏭 |
| Interviewer | The role that runs Discovery with the owner (was the Product Analyst) | 🏭 |
| Architect | The role that writes the spec on the golden path and the Milestone Map (was the Solutions Architect) | 🏭 |
| Context pack | What `jzf step start` returns: the role's file, the Step's instructions, at most one skill, the golden-path guides it needs, and its inputs | 🏭 |
| Project template | The golden path's starting repository, shipped in the package; `jzf init` creates each product's repository from it | 🏭 |
| Agent Step, Machine Step | A Step an agent does with a context pack; a Step `jzf` does deterministically (checks, merge, cleanup, records) | 🏭 |
| Finding record | One finding a check or review records to HQ with `jzf finding`; each check also closes with its count, zero included | 🏭 |
| Interview Round | One topic of the Discovery interview, committed when it ends, so a long interview can stop and resume | 🏭 |
| Phase | One of the big parts of the flow: Discovery, Planning, Delivery, Release (chapter 11); Feedback is on the Later list | 🏭 |
| Stage | A part of a Phase, made of Steps (chapters 15 and 16) | 🏭 |
| Round | One pass of a repeating Stage or Step, such as a Review Round | 🏭 |
| Task Way (kept) | How a Task is built. Version 1 has one: Contract First (D40); Test First and Build then Test are on the Later list | 🏭 |
| Work Request (kept) | A request for new or changed behaviour after a release; with the Feedback Phase, on the Later list (version 1 keeps demo comments as notes) | 🏭 |
| Approved Spec, Milestone Map (kept) | Planning's outputs: the spec the Manager approved, and the Milestones in order with the spec sections each delivers | 🏭 |
| Proof Walk (kept) | A script that uses the real feature once per acceptance criterion, shown able to fail | 🏭 |
| Examination | A role's check of another's work before it goes on: the Manager's Spec, Map and Task Examinations and its final Examination of a Milestone's evidence and diff; the Team lead's Contract Examination | 🏭 |
| First sitting | The owner's session in Discovery: Init, the interview, the brief, the setup list | 🏭 |
| Detached mode | On the Later list (D23, review R3-04): `jzf` outside the Pi, in a Claude Code cloud session, without HQ | 🏭 |
| Pushover | The notification service that tells the owner when they are needed, or a release is live | 🏭 |
| Tailscale | The private network through which the owner's phone reaches the Web App | 🏭 |
| Task rules | The limits a Task cut must meet: how many Tasks, the criteria per Task, a proof named for each criterion | 🏭 |
| Init Questions | The six questions `jzf init` asks: name, ambition, rigor, technical level, autonomy, budget cap (chapter 8) | 🏭 |
| Ambition | An Init answer (hobby, side project, business) that sets the interview's depth | 🏭 |
| Technical level | An Init answer (none, some, developer) that sets how the Interviewer words things | 🏭 |
| Budget cap | An Init answer: US dollars per Release Batch, at API-equivalent prices; recorded and shown beside the cost; its guard is on the Later list (D42) | 🏭 |
| Watchdog | HQ's check for silent or stuck agents: it prompts once, then marks the agent red (chapter 6) | 🏭 |
| Golden-path guides | The template, conventions per provider slot and Provider Notes the factory package ships (chapter 14) | 🏭 |
| Batch's branch | The branch a Release Batch's Milestones merge into; it merges into `main` at Release | 🏭 |
| Deploy Approval | In Ask first mode, the owner's yes before a production deploy (Later, D42) | 🏭 |
| Rigor | An Init answer (light, standard, strict) that sets the Review Round limit | 🏭 |
| `jzf next` | Starts the next planned Release Batch's Manager, if one is planned. Refuses while another batch still has Steps open (the calling batch's own Next Batch Step does not count). Run by the Release's last Step | 🏭 |
| Inbox | The Web App's Needs you view (chapter 17); not the friction inbox of chapter 11 | 🏭 |
| Context bank (kept) | What the Team lead keeps about its Milestone, so Engineers get context packs without rereading everything | 🏭 |
| Engineer roles | Implementer, Tester, Referee, Edge-case Tester; the Reviewer supports them (chapter 13) | 🏭 |
| Pause, resume, abandon | The owner's controls (D50, chapter 12): `jzf pause` stops new Step starts (`waiting: owner (paused)`), `jzf resume` wakes them, a quiet schedule pauses at set times, `jzf abandon` stops a batch or project for good and frees its login slots, keeping every branch and record | 🏭 |
| Active project | The one project version 1 runs at a time (D51); `jzf init` refuses while another is active, until it is finished or abandoned | 🏭 |
| Stuck | `waiting: owner (stuck)`: a run that stalls with no Step waiting on the owner (starts refused for a host reason, the ladder bouncing, a Release failing twice, nothing finished for hours); one Pushover with HQ's summary (chapter 12) | 🏭 |
| Since you last looked | The card at the top of Pulse that HQ builds from its records, with no tokens: what was merged, decided, defaulted, failed and spent since the owner's last visit, and what comes next (chapter 17) | 🏭 |
| Dead-man check | An external heartbeat service HQ pings every 5 minutes; it alerts the owner after 30 minutes of silence, when HQ itself cannot (chapter 20) | 🏭 |
| Measurement record | The work record the Release Report commits per batch: calendar time, allowance, cost, every owner touch and how long it took (chapter 16) | 🏭 |
| Batch pins | The factory package version, worker image digest and Claude Code version a Release Batch records; upgrades apply at Milestone boundaries (D52, chapter 14) | 🏭 |
