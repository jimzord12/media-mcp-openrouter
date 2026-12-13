---
chapter: 18
title: Build roadmap for version 1
status: agreed
decisions: [D7, D17, D25, D27, D28, D29, D30, D31, D35, D37, D38, D41, D43, D44, D47, D48, D49, D50, D51, D52, D53, D54, D56, D57, D58, D59, D60, D61, D63]
updated: 2026-12-10
---

# 18. Build roadmap for version 1

> 🏗️ **Shipyard**: how the factory itself is built and maintained.

## The problem

The owner's stated risk: projects left half finished, and too much put into version 1. A big design built bottom-up (every foundation first, the visible part last) is exactly how a project stalls: weeks of work and nothing to use. The roadmap has to give something usable at the end of every slice, and reach the finish line (D7: two hosted apps from `jzf init` to running) without growing.

## How it works

**The rules of the roadmap:**

- **Every slice ends with a demo** the owner can run or see, and is useful even if the next slice never happens.
- **One slice at a time** (the same rule as Finish Line: one active project). The one exception is the Golden Example, prepared by hand outside the factory alongside slices 2 to 4.
- **Riskiest first:** what might not work at all is tried before what surely works.
- **The Later list stays closed** ([chapter 9](09-version-1-scope.md)). A new idea during a slice goes there, not into the slice.
- **The factory's repository is built the traditional way** ([chapter 11](11-phases.md)): the owner with Claude Code, context files and skills. So building it needs the owner's attention; the factory's own savings start only when it runs.

**The slices.** Each has two budgets (D29):

- **Owner hours:** the owner's hands-on attention, including sittings and reviewing what agents produced.
- **Agent usage**, in **weekly allowances (WA):** one week of the owner's Claude plan. Assumed to be about one person driving Claude Code with Opus for a full-time week; not yet measured.

| # | Slice | Demo at the end ("done when") | Owner hours | Agent usage | Main spikes |
|---|---|---|---|---|---|
| 0 | Tracer bullet through the Pi infrastructure | From the phone, HQ starts a container whose agent commits to a scratch repository; the Git keeper pushes it; it survives a power cut | 16–28 (budget ~20) | 0.5–1 WA | S1–S6, S13, S15–S17, S19, S20 |
| 1 | Golden-path template and `jzf init` | One command creates a repository that deploys a "hello" app with sign-in to Vercel and Neon, CI green | 20–34 | 1–2 WA | S9, S18 |
| 2 | Event log and HQ core | A hand-run three-Step flow survives HQ being killed and restarted | 20–35 | 1.5–2.5 WA | S14, S23 |
| 3a | Containers and the Herdr adapter | HQ starts M1's work container, its Team lead and an Implementer; a runaway test is killed for memory and the agent survives | 25–40 | 1.5–2.5 WA | S21 |
| 3b | Keeping going without the owner | Agents carry on after a kill, a reboot and a usage limit; the owner pauses and resumes from the phone | 20–38 | 2–3 WA | S7 (before it), S8 |
| 4 | Web App v1 | Slices 2 and 3's runs, watched, paused and answered from the phone | 18–35 | 1.5–3 WA | |
| GE | **The Golden Example ready** (D57; any time after slice 1, alongside slices 2 to 4) | An existing open-source full-stack app, forked privately and adapted to the golden path, deployed; its feature checklist and walkthroughs written; its spec and its vague idea written | 8–15 | 0.5–1 WA | |
| 5 | Playbook and Delivery | One Milestone of the Golden Example's spec, built by agents, with evidence and a merged pull request, and scored against the real app | 50–90 | 4–8 WA | S22 |
| 6 | Discovery and Planning | From the Golden Example's vague idea, over SSH from the phone, to an approved Milestone Map, scored against the real app | 30–55 | 2.5–4.5 WA | |
| 7 | Release and Friction Triage | The Golden Example run end to end and released, rolling forward on a failed smoke check, then scored; a friction card swiped and filed | 20–35 | 3–6 WA | |
| 8 | Finish Line, run by the factory | Finish Line live; friction fixed in the factory's repository | 25–45 | 3–6 WA | S10, S12 |
| 9 | CVgen Studio, run by the factory | CVgen Studio live: **version 1 is done** | 25–45 | 6–12 WA | S11, S12 |
| | **Total** | | **about 277–495** | **about 27–52 WA** | |

"Slice 3" elsewhere in the book means both 3a and 3b. Slice 3b is the cost of keeping standing roles (D41).

**What binds is the subscription, not only the owner.**

- At about 10 owner hours a week, the owner's column is 28 to 50 weeks.
- At one weekly allowance a week, the agent column is 27 to 52 weeks.
- Both say six to twelve months of calendar time.
- The subscription binds harder: the owner's own Claude Code work on the factory draws on the same allowance, and the weekly limits stretch calendar time beyond agent time. With five Opus agents at once, a week's allowance may last a day or two of factory running.

Ways to shorten it:

- **Measure first.** Slice 5's first run gives a measured WA per Milestone; slices 8 and 9 are re-planned with it, not with these guesses.
- **Cheaper models for some roles.** Sonnet for the Implementer, Tester and Referee, decided with slice 5's measurements ([chapter 7](07-open-questions.md)).
- **A second subscription or a higher plan.** The owner's money choice, raised only if the measurements show the allowance, not the design, is what keeps version 1 waiting.

### Slice 0: tracer bullet through the Pi infrastructure

- Builds: an HQ stub, the worker image, the firewall, two login slots (one per kind of container) and the headless-token path, for S1 (D54), a stub `hq step finish` that hands a bundle to the Git keeper ([chapter 19](19-bootstrap.md)).
- Riskiest part: logins and first-run dialogs in a container (S1, S13); Herdr through `docker exec` (S2).

### Slice 1: golden-path template and `jzf init`

- Builds: the environment check, the Init Questions, and `jzf init`'s first half: the repository and its `plan` branch, pushed with the owner's `gh` login. HQ's token, the mirror and the `main` guard's baseline join `jzf init` in slice 2, with the Git keeper ([chapter 8](08-lifecycle.md#what-jzf-init-does-in-order), steps 3 to 5); the control container joins in slice 3a. Also: PGlite for tests, dependency settings, read-only workflows (D48), the ignored-build step for docs-only changes.
- The template: a fork of blur-stack (D60), one package: Next.js as BFF, a Hono service mounted at `/api`, Drizzle, Better Auth sign-in with GitHub (Google is a setting). The fork brings the Hono, Next.js and Better Auth wiring working; slice 1 changes sign-in, adds the tests, CI, Neon and `vercel.json` ([chapter 10](10-golden-path.md#how-it-works)).
- `jzf init <name>`, exactly:
  1. Runs the Environment Check: Node, pnpm, Git, `gh` (the Docker, worker-image and HQ checks arrive with slice 3).
  2. Asks the Init Questions ([chapter 8](08-lifecycle.md)); the name comes from the argument.
  3. Writes `.factory/project.yaml`.
  4. Creates the private repository from the project template (shipped inside the factory package), cloned into `./<name>`.
  5. Commits the template and `.factory/project.yaml`, pushes them to `main`, and creates `plan`. Nothing deploys yet, because no Vercel project is linked.
  6. Prints the template's setup checklist. It creates no control container (slice 3) and starts no Interviewer (slice 6).
- The owner does the checklist by hand, once:
  1. Link the repository to a Vercel project with `vercel link`, which does not deploy (importing it in Vercel's dashboard would start a first deploy that fails until the variables are set).
  2. Add Neon through Vercel's Marketplace (or a Neon account directly, if that route fails).
  3. Register a GitHub OAuth client.
  4. Set the Better Auth secret and the other environment variables in Vercel.
- The owner's next push to `main` then deploys through Vercel's own Git integration; the Release Steps come in slice 7.
- Slice 6 turns the same checklist into the Owner Setup List, with `jzf secret set` and `jzf setup verify`.
- Budget: widened from 16–30 owner hours and 1–1.5 WA when the template became a fork of blur-stack (D60). The fork saves the Hono, Next.js and Better Auth wiring, but slice 1 now also removes its organisations, role-based access control and passwords, and adds the whole test setup, which the fork lacks.
- Riskiest part: Better Auth's callbacks per preview and production on Vercel (the fork already has the cookies on one domain working locally); Neon per preview branch (S9); PGlite (S18).

### Slice 2: event log and HQ core

- Before it starts: the owner decides the open proposal in [the factory as a core plus packages](../factory-modularity-vision-2026-12-13.md#a-proposal-for-version-1) (HQ reads the Playbook graph and the roles as data, and its code names no Phase, Stage, Step or role), and it is recorded in [decisions.md](decisions.md).
- Builds:
  - the event format; work records in Git and their cache; HQ's runtime SQLite (D30);
  - the two CLIs over one shared library (D63): `hq` for agents, through the mailbox, and `jzf` for the owner, through the host socket;
  - the mailbox with `out/` and `in/`, read as hostile input (D31, D47);
  - the Git keeper with mirrors, bundles and fast-forward pushes on `plan`, `batch/<name>` and `m/<id>` (D38, D47);
  - the `main` guard: no push to `main`, and a check of `main` after every push or merge (D53);
  - states and guards, with one list of waiting reasons; Doppler for the factory's secrets (D35); batch pins in `.factory/` (D52);
  - Step outcomes and the Playbook graph in HQ, with its loop counters (D58);
  - a worktree per Tab, `finish` staging only its outputs and rebasing before it bundles, and the keeper's record-only commits (D59);
  - the host commands' Unix socket;
  - `jzf init` steps 3 to 5 ([chapter 8](08-lifecycle.md#what-jzf-init-does-in-order)): HQ's token for the repository, the mirror, the `main` guard's baseline.
  - D58 and D59 add about 2 to 3 days, inside the slice's ranges.
- Requests: `hq step start`, `finish --outcome`, `step fail`, `step skip`, `wait`, `hq sync`, `hq finding`, `jzf status`.
- Demo detail: `jzf status` shows the right state after killing HQ and restarting it; a request made while HQ is down is answered after the restart, once.
- Riskiest part: `step finish` happening exactly once (commit, bundle, push, record, reply) across HQ crashes and GitHub outages; the mailbox under attack (S14).

### Slice 3a: containers and the Herdr adapter

- Builds:
  - the two kinds of container (D44);
  - login slots holding the credential only, with managed settings (D49);
  - admission with caps, one active project (D51), memory limits and firewall checks;
  - HQ pruning stopped containers and old images;
  - Herdr through `docker exec`; observed states and the watchdog.
- Requests: `hq start milestone`, `hq start engineer`, `hq stop`, `jzf doctor`.
- Riskiest part: reading idle, blocked and dialog states from a terminal screen; memory caps that hold (measured in slice 0 by S15 and S17).

### Slice 3b: keeping going without the owner (D37)

- Starts after spike S7, run before slice 3b, decides standing roles or a fresh agent per Step (D41).
- Builds:
  - HQ prompting a pane on an event; restoring standing roles after a reboot;
  - the wake after a usage limit (D17); `waiting: owner` with Pushover;
  - the failure ladder with its escalation order (Team lead, Manager, then stuck); stuck-run alerts (about 1 day);
  - the owner's controls: pause, resume, a quiet schedule and abandon (D50, about 1 to 2 days);
  - token-expiry warnings and `jzf away` (half a day); the dead-man check (an hour); `jzf upgrade` (D52, about 1 day).
- Also builds: escalation to the Manager; event prompts queued during a usage limit; resume prompting the panes whose starts were refused; a rerun resetting its worktree.
- Requests: `hq wait --for`, `hq status --mine`, `hq start architect --change`, `hq escalate`.
- Demo detail: the Pi is rebooted mid-Milestone and the Manager and Team lead carry on from their records; a real usage limit pauses and wakes them; a firewall rule removed by hand produces one "stuck" Pushover.
- Riskiest part: a wake prompt landing in a dialog or a menu (S16); restoring a role that was mid-question. S7 itself costs about 1 WA.

### Slice 4: Web App v1

- Builds: Pulse, Needs you and Run map over Tailscale; Origin checks and agent text labelled ([chapter 17](17-web-app.md)); the Since you last looked card; `jzf report` as a page; "HQ unreachable"; Pause and Resume; Approve brief and Done, verify in Needs you.
- Request: `jzf report`.
- Riskiest part: the owner's taste iterations on a phone; live state across reconnects.

### The Golden Example (D57)

- What: a third app that tunes the factory before the two apps that test version 1. A known app, so every run has an answer to compare against.
- Chosen by the owner: [ibuiltthis](https://github.com/kulkarniankita/ibuiltthis) (D61), a small Product Hunt-like site from a YouTube build, MIT.
- Adapted the old way, with Claude Code (about 8 to 12 hours of agent work): forked into a private repository and moved onto the golden path (Next.js, Hono, Better Auth, Neon, Vercel).
- Hidden from the factory: its repository is outside the factory's reach, and the vague idea names neither the app nor its source, so research is unlikely to find this repository; finding similar apps is expected and fine.
- Scored by behaviour, not by code: a feature checklist and walkthroughs (for example "sign in with GitHub, submit a product, an admin approves it, vote") run against both apps. How to score a run, and whether an agent can play the owner in its interview, is for the testing design session ([chapter 7](07-open-questions.md#then-the-testing-design-session)).
- Rerun after Playbook changes, it is the factory's repeatable benchmark.

### Slice 5: Playbook and Delivery

- Tunes on: the Golden Example's spec, written from the real app.

- Builds: Delivery's roles; [chapter 15](15-delivery-flow.md)'s Steps with Contract First; context packs from the mirror; pinned skills; finding records; Full Verification's change list (D48).
- Requests: `hq ci run`, `ci wait`, `hq pr open`, `pr merge`.
- Riskiest part: the Playbook converging unattended. Each tuning run of a Milestone costs about 0.3 to 0.6 WA, and 8 to 15 runs are plausible.

### Slice 6: Discovery and Planning

- Builds: the Interviewer, Interview Rounds bounded by the golden path's provider slots, the Brief, the Setup List and its verification, the Architect, the spec and the map with their reviews.
- Also builds: Brief Approval reaching HQ; the live sitting's rule for the Stop hook; Setup Verify as HQ's Step.
- Requests: `jzf brief approve`, `hq start reviewer`, `hq blocker`, `hq default`, `jzf secret set`, `secret check`, `jzf setup verify`.
- Riskiest part: a spec good enough for unattended Delivery; every Discovery test costs the owner a real 30 to 60 minute sitting.

### Slice 7: Release and Friction Triage

- Runs: the Golden Example end to end, from `jzf init` and its vague idea to deployed, then scores it. Its rough edges are fixed here, so the two apps meet a smoother factory.
- Builds: the Manager's Release (D44); the Review stack (D43); the batch's measurement record; the owner fix request and the walking skeleton's 24-hour wait (D56, about 1 to 2 days).
- Also builds: the Release Candidate's CI run on the batch head; a finished project (its control container stopped, a `records` pull request); filing issues as HQ's own action.
- Requests: `hq deploy wait`, `hq issue search`, `hq card`, `hq friction`, `hq next`, `hq wait --for owner-request`.
- Riskiest part: reading Vercel's deploys and logs on the Hobby plan within its short log retention; a production smoke check without the test sign-in.

### Slices 8 and 9: the two apps

- Slice 8, Finish Line: 2 to 3 of its owner hours are sittings, the rest fixing factory friction; agent usage is 2 to 4 WA for the run and 1 to 2 for fixes. Riskiest part: the first run on an unknown app surfaces flow bugs the Golden Example did not; S10.
- Slice 9, CVgen Studio: agent usage is 5 to 10 WA for the run and 1 to 2 for fixes. Riskiest part: Typst on Vercel Functions (S11).

**Why slice 0 comes before slice 1 (D28):** the Docker-first design (D27) rests on spikes no one has run on the Pi (isolation, subscription login in a container, Herdr in containers, the phone reaching HQ). A failed spike changes the architecture; the template's risks do not. Slice 0 is the bootstrap's last step ([chapter 19](19-bootstrap.md)).

**Why slice 1 next:** it holds the riskiest unknowns of the golden path (Next.js, Hono, Better Auth and cookies in one Vercel project; Typst later for CVgen), and it is useful at once without the rest: the owner can build with the template and Claude Code the old way.

## Why this and not something else

- **Template first** (D25, until 9 December 2026): the golden path's unknowns were the riskiest part, until the Docker-first design (D27) brought spikes that could change the architecture. Replaced by D28: slice 0 first.
- **HQ core first** (foundation first): clean, but the first demo would be a terminal state dump, and the golden path's unknowns would surface only in slice 5.
- **Web App first**: the most fun, but nothing to show in it yet.
- **One big build, then the first run**: the half-finished pattern the roadmap exists to prevent.
- **Sizes S, M and L** (about nine and a half weeks in all): the design session's first guess, before design review 3 counted the work. Replaced by the two budgets on 10 December 2026.

## Example

End of slice 1: on the Pi, `jzf init demo` asks the Init Questions (the name comes from the argument), creates `demo` on GitHub from the template and prints the setup checklist. The owner does the checklist in about fifteen minutes and pushes; two minutes later Vercel shows a URL where "Sign in with GitHub" works. Even if the owner stops there, every future project starts from that template.

## For visuals

- Twelve stepping stones (slices 0 to 9, with 3 split in two, and the Golden Example) across a river to an island labelled "two apps live", each stone with its demo written on it.
