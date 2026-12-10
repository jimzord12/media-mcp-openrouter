# Factory design session: Docker-first merge (9 December 2026)

A design session that merges the owner's Docker-first research (running the factory on a Raspberry Pi) into [the JZ Factory book](jz-factory-book/README.md), and reviews the book with fresh eyes.
Started by the Manager of Release Batch `v1-shared-service` at the owner's request.
Design only: nothing here is in force until written into the factory itself.

Branch: `drafts/jz-factory-book-docker-first`.

## Starting point

- The book already names a Raspberry Pi 5 as the reference machine (chapter 2) and leaves Docker as an open question "before slice 3" (chapter 7).
- So the Docker-first research mostly answers chapter 7's Docker row, and may reshape chapters 3, 4, 5, 17 and 18.

## The source

The owner's Docker-first research: "Software Factory: Raspberry Pi 5 infrastructure blueprint", version 1.0, 9 December 2026 (837 lines; 20 interview answers Q01 to Q20 marked LOCKED, plus assistant-proposed defaults, gates G0 to G11, a runbook and an operations handbook).
Called "the blueprint" below. Not in the repository yet: committing it needs the owner's OK.

## Map: the blueprint against the book

Legend: ✅ agrees, ➕ extends the book, ⚔️ conflicts (needs an owner decision).

| # | Topic | Book | Blueprint | Kind | Chapters |
|---|---|---|---|---|---|
| M1 | The machine | Pi 5 as reference machine, always on (ch. 2) | Pi 5 8 GB, Pi OS Lite 64-bit, Ethernet, microSD, Docker Engine; no IaC, manual runbook | ✅➕ | 2 |
| M2 | Where agents run | One Herdr server; Workspace per Release Batch, Tab per Milestone, Pane per agent (D4) | Q12 LOCKED: a container per Release (Manager) and per Milestone (Team lead + Engineers), each with its own Herdr server; independent clones | ⚔️ | 3, 4 |
| M3 | Who starts agents | The Manager and Team leads start agents through Herdr themselves (D2) | "Agents decide, dispatcher executes": a trusted host dispatcher validates and performs every Docker/Herdr operation | ⚔️ | 3, 4, 12 |
| M4 | Factory HQ vs dispatcher | HQ: state, transitions, guards, API, serves the Web App | Dispatcher + Hono API on the host, systemd, loopback only | ✅ same thing, renamed; HQ gains Docker control | 3 |
| M5 | Source of truth | Git event log is the truth, written in each Step's commit; libSQL is a cache rebuilt from Git (D3) | Local SQLite is authoritative; sanitized JSONL exported to GitHub in batches through an outbox; Git is not a transactional store | ⚔️ | 5, 6, 12 |
| M6 | Web App hosting | Served by HQ on the Pi, reached over Tailscale (D24) | Q05 LOCKED: Next.js portal on Vercel; the browser calls the Pi over Tailscale Serve (CORS, exact Origin, Tailscale identity headers); Pi-hosted same-origin as fallback | ⚔️ | 17 |
| M7 | Engines | Claude Code only in version 1 | Claude Code and Codex both REQUIRED in the worker image; subscriptions only, no API keys (Q06) | ⚔️ small | 4, 9 |
| M8 | Subscription auth | Not covered | Go/no-go gate G4: native login per container slot, no shared writable `~/.claude` across containers, refresh races | ➕ big risk | 4, 18 |
| M9 | Secrets | `jzf secret set`, Owner Setup List (slice 6) | Doppler Cloud (Q13) for the factory's own secrets; scoped per trust domain; deploy secrets never in engineer containers | ➕ | 8, 16 |
| M10 | Notifications | Pushover per Blocker Decision | Pushover (Q14), levels info/warning/critical, dedupe | ✅➕ | 17 |
| M11 | CI and heavy work | GitHub CI | Heavy builds, Playwright/E2E, production builds on GitHub Actions; Pi does lint, typecheck, small tests (Q10) | ➕ | 15 |
| M12 | Resources | No limits | Static caps + admission checks (Q16): start with 1 release + 1 milestone + 1–2 engineers, ~4–5 agents total | ➕ | 4, 12 |
| M13 | Security | Not covered | Nine-control baseline: worker network isolation, non-root, no Docker socket, SSH keys only, tailnet grants | ➕ | new |
| M14 | Turso | Optional sync | Optional, only after semantics validation; replication is not backup | ✅ | 5 |
| M15 | Roadmap | Slice 1 = template + `jzf init` (risk first, D25) | Stages 0–7, infrastructure first, gates G3/G4/G5 go/no-go before unattended agents | ⚔️ order | 18 |
| M16 | Phone sitting | Discovery in a Claude Code cloud session (D23) | Claude/Codex app on the phone conducts the sitting and prepares the repository | ✅ | 8 |
| M17 | Enforcement | `jzf step finish` the only commit path (D5) | Push credentials dispatcher-managed or scoped helper; same-container roles share credentials | ➕ | 6 |

## Decisions

One section per decision, in the order taken. A later section wins over an earlier one it contradicts.

### S1. Revise the book in place

- **Question:** revise the book in place, or write a new edition beside it?
- **Chosen:** in place, on branch `drafts/jz-factory-book-docker-first`. Each changed chapter keeps the old choice under "Why this and not something else" with its date.
- **Why:** the blueprint changes about 8 of 18 chapters (2, 3, 4, 5, 12, 17, 18, plus decisions and glossary) and adds one (security and infrastructure). That is under half. The book's own rule says it holds what is true now; Git keeps the old text.
- **Who:** the design session, after the owner sent the blueprint without objecting; reversible.

### S2. Agents run in containers, and HQ starts them (map rows M2, M3, M4)

- **Question:** where do agents run, and who starts them?
- **Options:** A, the blueprint folded into HQ (HQ is the dispatcher; a container per Release Batch and per Milestone, each with its own Herdr; agents decide, HQ executes every start through `jzf`); B, one container per project with agents starting agents; C, the book as written, everything on the host.
- **Chosen:** A, by the owner.
- **Why:** isolation between Milestones and projects, one trusted place that enforces caps and roles, and it matches the owner's locked Q12. D2 is kept (an agent decides the flow); D4 changes (the container replaces the Herdr Workspace and Tab as the physical boundary).
- **Open follow-up:** how `jzf` inside a container reaches HQ (the blueprint proposes a file mailbox the host polls).

### S3. The blueprint goes into the repository

- **Chosen:** committed as [sources/pi-infrastructure-blueprint-2026-12-09.md](jz-factory-book/sources/pi-infrastructure-blueprint-2026-12-09.md), unchanged.
- **Why:** the owner confirmed it holds nothing sensitive; checked for IPs, hostnames and paths (only public DNS resolvers, RFC ranges and placeholders).

### S4. A tracer bullet through the Pi infrastructure (raised by the owner; placement pending)

- **Owner's idea:** when the factory's own repository is created, migrate the docs and lessons from this project, review the plan again, decompose it into Milestones and Tasks, and make one of them a tracer bullet: something very small that touches the whole Pi infrastructure end to end.
- **Session's view:** yes. It is the riskiest-first rule (D25) applied to the blueprint's go/no-go gates (G3 isolation, G4 subscription login, G5 Herdr in containers, G7 phone to Pi).
- **Pending:** where it sits in the roadmap.

### S5. The tracer bullet is slice 0 (book D28)

- **Options:** A, slice 0 before the template; B, slice 1 first, the tracer bullet before slice 3.
- **Chosen:** A, by the owner ("infrastructure is even more important").
- **Why:** a failed gate (G3, G4, G5, G7) changes the architecture; the template's risks do not.
- **Added by the session:** a one-week timebox, and only gates G0 to G5 and G7 in slice 0. The blueprint's full stages 0 to 6 are weeks of infrastructure with nothing to show, the owner's stated failure pattern.
- **Written:** chapter 19 (bootstrap), slice 0 in chapter 18, D27 and D28 in decisions.md, the build-method question in chapter 7.

### S6. The session's stance (owner, 9 December 2026)

- The owner asked the session to act as a close friend, stakeholder and co-founder, not an assistant: honest, harsh when needed, always challenging the owner's ideas and pushing back where it helps the project.

### S7. Comprehension: the owner can always see what is happening (raised by the owner; shape pending)

- **Owner's point:** agents move faster than a human can follow, a main reason AI projects fail. At any moment the owner must be able to ask an agent what is going on and get a 2 to 5 minute visual, high-level picture.
- **Session's view:** agreed, it is the core risk. Pushback: an agent writing a fresh visual summary each time is costly and reports what the agent believes, not what happened. The picture should be rendered from recorded state (the roadmap, HQ's events, the decision log), with the agent only adding narration.
- **Pending:** its shape.

### S8. The Story: shape settled, design deferred (answers S7)

- **Owner's answer:** a combination. Keep the Task roadmap, and add a separate one told as a story: what this is, the problem it solves, the roadmap, and how we reached the current state. In small chunks (about a minute each), top-down, deeper only on request. Its predefined, low-token design is a separate session, after Media MCP is complete.
- **Added by the session:** the Story is built from recorded material, not an agent's memory; and its raw material starts now: each finished Task or slice writes a short story entry, from slice 0 on. Cheap, and it covers the month-away case during the factory's own build, before HQ exists.
- **Written:** chapter 17 (a requirement section), chapter 7 (the open design).

### S9. Slice 0's budget unit (pending)

- **Owner's point:** a calendar timebox is a poor measure, because the owner's hours vary from week to week; measure in tokens instead.
- **Options:** A, two budgets (about 12 owner hours and about one weekly allowance of agent usage), whichever runs out first; B, agent usage only; C, owner hours only.
- **Chosen:** A, by the owner (book D29).
- **Why:** owner hours vary week to week, so a calendar week misleads; agent usage alone misses the hands-on infrastructure work, where the real risk of polishing lies; on a subscription, the visible measure is the share of the weekly allowance, not exact tokens.

### S10. The truth is split by kind (map row M5; book D30)

- **Options:** A, split by kind; B, SQLite as the authority for everything (the blueprint); C, Git for everything.
- **Chosen:** A, by the owner, after walking through runtime events, the outbox, where one event is stored and how often it is sent.
- **What it means:** work records stay in Git in each Step's commit (D3 kept for them). Runtime events live in HQ's SQLite on the Pi; the outbox is the unsent rows; an exporter appends them to a private ops log on GitHub every 15 minutes, one commit per batch, one file per month.
- **Why:** the microSD card is the Pi's likeliest failure, and the work must survive it; runtime events come by the hundred an hour and would turn Git into a queue; HQ must never wait for GitHub.
- **Limits, set by the session as defaults:** outbox alarms at 1 hour (warning) and 24 hours or 10,000 events (critical), never dropped; runtime history 30 days then daily summaries; heartbeats overwritten; metrics 7 days; ops log one file per month.
- **The owner's questions on the way** (useful for the Story): is the outbox "the last 1000"? (No: a queue of unsent events, all sent.) Does it hold work events? (No: only runtime events.) Where is one stored, and when sent? (In SQLite at once; exported every 15 minutes.)
- **Written:** chapter 5 rewritten, D30, glossary (work record, runtime event, outbox, ops log, story entry).

### S11. `jzf` reaches HQ through a mailbox folder (book D31)

- **Options:** A, a mailbox folder per container; B, a socket file per container; C, a firewall hole to HQ's API.
- **Chosen:** A, by the owner.
- **Why:** no network path from a container to the Pi; requests survive an HQ restart on disk; identity comes from the folder, not the request.
- **How (owner asked):** a file watcher on Linux is `inotify`, events from the kernel, not polling, and it works through native bind mounts. Because watchers can miss events: a scan at start, the watcher, and a 30-second sweep. Writes go to `tmp/` then are renamed into `requests/` (a rename is atomic, so no half-written file is ever read). A handled request ID gets its old reply again: idempotency, as the owner named it. `jzf` polls its reply every 200 ms.

### S12. HQ pushes through a pusher container (book D32)

- **Options:** A, HQ through a short-lived pusher container; B, a token in each agent container; C, HQ pushing from the host on the shared workspace.
- **Chosen:** A, by the owner.
- **Correction to the owner's sketch:** the pusher does not talk to Doppler itself. HQ, on the host, reads the token from Doppler and hands it to the pusher as a file; a Doppler token inside any container would undo the boundary.
- **To verify in slice 0 or 2:** `git push` from a read-only mount (Git may try to update its remote-tracking ref).

### S13. Chapters rewritten for the containers

- Chapters 3, 4 and 6 rewritten for D27, D31 and D32; chapter 20 added (the Pi infrastructure and its security, condensed from the blueprint, with the gates mapped to slices); glossary and chapter 7 updated.
- Still open from the map: M6 (Web App hosting: HQ on the Pi, or the blueprint's locked Vercel portal), M7 (Codex in the version 1 image), M9 (Doppler against `jzf secret set`), and the build method of the factory's repository.

### S14. HQ serves the Web App over Tailscale (map row M6; book D33)

- **Options:** A, HQ serves a static build over Tailscale; B, Cloudflare Tunnel and Access; C, a Vercel front end calling the Pi over Tailscale (the owner's Q05).
- **The owner's path to it:** first preferred not hosting on the Pi and asked about Cloudflare Tunnel; the session pointed out the Tunnel moves nothing off the Pi and puts HQ, root-equivalent through Docker, on the internet. The owner then argued for C, correctly: strangers get static files but cannot reach the API, and Tailscale Serve strips and sets identity headers. The session confirmed that, and named what C misses: no server-side rendering, Chrome's local-network protection (untested), version mismatch between two deploys, and a compromised Vercel account acting as the owner from the owner's own device.
- **Chosen:** A, by the owner ("you convinced me").
- **Why:** C works but adds four risks and buys almost nothing (the page would load empty while the Pi is off). Both use the same static build, so moving to Vercel later costs hours.
- **Written:** chapter 17 "Reaching it", D33.

### S15. Claude only in version 1 (map row M7; book D34)

- **Options:** A, Claude only; B, Codex in the image but unused; C, Codex as a second engine in version 1.
- **Chosen:** A, by the owner.
- **Why:** slice 0 tests one subscription login, not two; the friction inbox shows a Codex Team lead using up a Plus window in 12 to 30 minutes; the engines file allows Codex later with no redesign. Overrides the blueprint's "Codex REQUIRED" for version 1.

### S16. Doppler for every secret, synced to Vercel (map row M9; book D35)

- **Options:** A, Doppler for everything, synced to Vercel; B, Doppler for the factory, Vercel for products; C, a local encrypted store.
- **Owner asked first:** why does Vercel need secrets? Answer: not for the factory (its Web App is on the Pi, D33) but for the products, whose server code on Vercel needs its database URL, auth secret, GitHub App keys and OpenRouter key at runtime.
- **Chosen:** A, by the owner.
- **Why:** one vault; secrets set or rotated from the phone in Doppler's web app with no SSH; a dead SD card loses none.
- **To verify:** Doppler's Vercel sync on the free plan; if not, B with no redesign.

### S17. The factory is built traditionally, with structure: the Pirates protocol (book D36)

- **Options:** A, planned with structure and built traditionally; B, built by the current JZ Software Factory; C, a hybrid.
- **Evidence shown:** in `v1-shared-service`, Milestone 1 cost $98, Milestone 2 $111 (38 agents), the Repair $59 (121 agents, 9.4M tokens), Spec Review 8 Rounds about 1.2M tokens.
- **Chosen:** A, by the owner, using the owner's own delivery system from the owner's company work, named here the **Pirates protocol**: a First Mate (the default agent the owner talks to; renewed by succession after 3 to 5 compactions, instead of one Manager per Release Batch) starts Captains (new isolated agents in Herdr Tabs), each working a Program (work bigger than a session, with its own Backlog.md, state and decisions). Plus Addy Osmani's Agent Skills, and a setup agent that reads the owner's three latest projects and company repositories for inspiration.
- **Later:** the session will read the owner's workspace code and may question a First Mate in one batch of questions.
- **Session's cautions given to the owner:** company code and process stay out of this public repository and out of the factory (notes, not copies); the inspiration read gets a small budget, not an open-ended study; whether the First Mate's succession beats one Manager per Release Batch for the factory's own product flow is a review item for later, not a change now.

## Review of the book: 5 closed Rounds (the owner's call)

Each Round is a new Reviewer with no memory of this session, with a different lead lens. The session fixes between Rounds, and brings the owner only what needs the owner.

### Round 1: consistency

- **Result:** FINDINGS: 2 Critical, 15 Important, 8 Minor (R1-01 to R1-25). About 124k tokens.
- **All fixed by the session, none needed the owner.** The main ones:
  - Slice 0's tracer bullet now pushes through the mailbox and the pusher, not from the agent's container (R1-01).
  - Slices 2 and 3 rewritten for D27 and D30 to D35 (R1-02, R1-03).
  - Old Docker row removed from chapter 7; chapter 9's version 1 table, chapter 2, chapter 8's Init and chapter 16's Init updated for containers (R1-04 to R1-08).
  - Chapter 12's events split by kind; a Step waits for its push when GitHub is down (R1-09, R1-15).
  - Every GitHub, Vercel and Doppler action a Step needs is now a `jzf` request that HQ executes (a table in chapter 6) (R1-14).
  - The pusher builds a fresh repository and fetches only the exact commit, so the workspace's own Git config cannot redirect the token (R1-16).
  - Tokens and cost are fields of `step.finished`, read by HQ, not by `jzf` (R1-17, R1-25).
  - README status, decision rows D3, D25, D27, D34, front matter, glossary (dispatcher, tracer bullet, slice, gate, admission, Doppler, Tailscale Serve), container names, the first batch's provisional container name (R1-10 to R1-13, R1-18 to R1-24).

### Round 2: gaps

- **Result:** FINDINGS: 4 Critical, 12 Important, 8 Minor (R2-01 to R2-24). About 142k tokens. Root: the book defined one container well, but not what crosses between containers, or between a container and GitHub.
- **Fixed by the session** (book D37 and D38 record the new design):
  - Containers get code from a trusted bare mirror on the host, refreshed by `jzf sync`; a branch model; fast-forward pushes only (R2-01, R2-05; D38).
  - A pool of login slots the owner logs in once (R2-02).
  - `jzf wait --for` plus HQ prompting the pane on the event; restoring the standing roles after a reboot (R2-03, R2-04; D37).
  - A container and agent lifecycle table (R2-06); a failure ladder with a rerun cap (R2-08); `waiting: owner` with Pushover, Blocker reminders, a Doppler cache (R2-09); owner writes exported and then committed by the consuming agent (R2-10); `jzf step wait` (R2-11).
  - Template triggers so pushes cost no previews or CI (R2-12); where checks run, container versus CI (R2-13); a test-only sign-in in non-production builds (R2-14, small template scope, accepted); the path after a rollback (R2-15); guards and budget exemption (R2-16).
  - Minors R2-17 to R2-24: event files per Step instance, `step.started` committed at finish, rebuild after a dead card, detached mode, Interviewer-waiting notice, a changed answer becomes a Work Request, issues held for the owner's tap while the factory repository is public, out-of-memory ends the attempt.
- **Brought to the owner:** R2-07, HQ's own credentials (a factory GitHub App or per-product tokens), now in chapter 7 as an owner decision.

### S18. HQ's GitHub access: a fine-grained token per repository (review R2-07; book D39)

- **Options:** A, a factory GitHub App with a token per request; B, a fine-grained token per product made by hand; C, one classic token.
- **Chosen:** B for version 1, by the owner; A goes to the Later list.
- **Why:** two apps and the factory's repository mean three tokens, a few minutes each; the App's extra code is not needed yet. Expiry is handled as `waiting: owner (credential)` with a Pushover.

### Round 3: scope

- **Result:** FINDINGS: 1 Critical, 14 Important, 6 Minor (R3-01 to R3-21). About 130k tokens. Headline: the roadmap as designed is about 21 to 31 full-time weeks, not the 9.5 chapter 18 states; with the cuts, 13 to 18.
- **Accepted by the owner and applied (book D40):** R3-03 (runtime events stay on the Pi, no ops-log export), R3-06 (three Web App views, `jzf report`), R3-08 (Tasks one after another), R3-09 (product secrets in Vercel, Doppler for the factory only: D35's option B), R3-13 (CI gates only Full Verification and the Release), R3-15 (slimmer slice 0; 4 owner hours for bootstrap step 3), R3-16 to R3-21 (one-second mailbox poll; one Git keeper for mirror and push; static caps; a flat engines file; no Cut Check, Map Check, Tidy Pass, Scout or Evaluation Cases; smaller cuts; two kinds of notification).
- **R3-14, the owner's variant:** one Task Way, as the reviewer proposed, but **Contract First**, the strictest, not Test First. The owner's reason: the vision puts autonomy and the owner's time far above tokens and unattended time.
- **The owner's rule on cuts:** nothing cut is forgotten. Every cut item is on chapter 9's Later list, marked "cut in review Round 3", with what is already known; when the factory's backlog is populated (bootstrap step 3), every Later-list item becomes a backlog task tagged `someday`.
- **Pending with the owner:** R3-01 (re-sizing the roadmap with two budgets per slice), R3-02 (HQ starts a fresh agent per ready Step; the owner asked whether this bypasses the Pirates protocol), R3-04 (detached Discovery, in plain language), R3-05 (Feedback to Later), R3-07 (one control container), R3-10 (fixed Init settings), R3-11 (roll forward instead of rollback), R3-12 (Friction Triage by hand). The owner wants more detail on R3-05, R3-10, R3-11 and R3-12.

### Round 3: the owner's answers

- **Accepted:** R3-05 (Feedback leaves version 1; it ends at "deployed"; demo comments are notes), R3-11 (roll forward; rollback waits for real users), R3-04 (Discovery from the phone in a cloud session leaves version 1; the sitting is held over SSH; the owner accepted the price). Each is on chapter 9's Later list.
- **R3-02 kept (book D41):** the standing Manager and Team leads stay. The owner's argument: escalation (an Engineer asks its Team lead, who may ask the Manager) needs routing machinery in a per-Step model too, so the saving is unproven. A comparison spike before slice 3 decides with evidence (chapter 7 lists its edge cases); slice 3 budgets 1 to 1.5 weeks for D37.
- **Pending:** R3-10 (Init Questions: the owner argues that context about the person is a core philosophy, and the saving is a few hours), R3-07 (control container; the owner asked how login slots work), R3-12 (Friction Triage by hand).

### R3-10: all six Init Questions stay (book D42, 10 December 2026)

- **The owner's challenge:** cutting from 6 questions to 2 saves a few hours at most, and context about the person is the project's core philosophy.
- **The session agreed:** the Reviewer mixed asking (cheap context) with modes (code paths). All six are asked and given to every agent as context; only Strict mode's machinery (waiting Product Questions, Deploy Approval) and the budget-cap guard go to Later. Version 1 runs in Autopilot and records costs.

### R3-12: the owner's Review stack (book D43, 10 December 2026)

- **The owner's evidence:** at the current factory's Pit Stops the owner never reads the friction report and answers "yes to all"; so "the owner reads reports" (the Reviewer's cut) would not work, and silent filing (D16) hides decisions.
- **The owner's idea, adopted:** a Review stack in the Web App: friction recommendations and hard-to-undo Manager decisions as swipe cards (right accepts, left rejects), each read in 20 to 30 seconds, a tap for details; Card Groups split a big decision into one bounded subject. Nothing is filed without a swipe right.
- **Session's notes:** it brings back part of the cut Decisions view, as a filtered stack rather than a history browser; the four-line card is what keeps "yes to all" honest. About 1 to 2 days.

### The Story as motion graphics (owner's idea, 10 December 2026)

- **Idea:** the Story (S8) told as short motion-graphics videos, built from a small kit Claude can drive, so every explanation looks and moves the same way.
- **Session's view:** a strong fit for the comprehension goal, and more tokens per explanation; it belongs to the separate Story design session, after Media MCP, starting with web research. The session gave the owner a research prompt.

### Two kinds of container; the Manager runs the Release (review R3-07; book D44, 10 December 2026)

- **The owner's path:** could not picture it; asked whether it changes the company protocol (no: it is the Factory Floor's boxes, not the Shipyard's way of working); a before/after diagram and a day-by-day flow made it click. The owner then noticed that a Release Team lead has nobody to lead.
- **Chosen:** A for both. One 🧠 control container per project (Interviewer, Architect, Manager: read, plan, judge, never run product code) and one 🔨 work container per Milestone (Team lead, Engineers). The Manager runs the Release from the control container; HQ runs its machine Steps; the smoke test runs on CI. At most two login slots.
- **Clarified:** the Manager and Team lead do not drive Herdr themselves; they ask HQ through `jzf`, and HQ drives Herdr in the box.

### Spikes get a register (book D45) and the two worlds get names (book D46)

- **Spikes:** chapter 21, one row per unknown only the real machine can answer: what it holds up, the test, pass criterion, the fallback, the slice, the status. Chapter 7's "facts to verify" moved there. Products keep the walking skeleton. (The owner raised it; option A taken as the session's recommendation once R3-02 became a spike, and not objected to.)
- **Two worlds, chosen A by the owner:** 🏭 the Factory Floor (how the factory builds projects; its roles named the **Company Protocol**) and 🏗️ the Shipyard (how the factory itself is built; the **Pirates protocol**). Two Parts in the README, a banner on every chapter, a World column in the glossary. The owner: "by changing the names now everything is clear".

### Motion-graphics research prompt

- The owner's content aims (live-feeling architecture diagrams, flows, pipelines, code snippets) and seven repositories to inspect are in [story-motion-graphics-research-prompt.md](story-motion-graphics-research-prompt.md). The owner's private source list is not in the repository.

## Review Rounds 4 to 6 (the owner's request, 10 December 2026)

- **The owner's ask:** run reviews to find issues, gaps and enhancement opportunities; start with 3 iterations.
- **Plan:** one fresh Reviewer per Round, one at a time, fixes between Rounds:
  - **Round 4:** security and feasibility, plus per-slice sizing input for R3-01 (chapter 18).
  - **Round 5:** gaps and enhancement opportunities: does the book deliver the vision (autonomy, the owner's time, comprehension)?
  - **Round 6:** readability, as a newcomer reading the book cold.

### Round 4: security and feasibility

- **Result:** FINDINGS: 2 Critical, 13 Important, 9 Minor (R4-01 to R4-24), plus per-slice sizing input for R3-01. Root: the book drew the trust boundaries well at the network, but not at the files HQ reads and the folders containers share (the mailbox, the login slot, the workspace), and it assumed memory limits and CI results it had not checked.
- **Fixed by the session** (book D47 to D49 record the new design):
  - **Mailbox and Git keeper (D47):** the mailbox splits into `out/` and a read-only `in/`; HQ reads it as hostile input (no links, regular files only, size caps, strict request IDs, schemas); request IDs are derived from the Step instance, so retries are idempotent; context packs come from the mirror, never a workspace (R4-01, R4-20). Finished work reaches the Git keeper as a `git bundle` through the mailbox, so no workspace is mounted into it; containers clone from the read-only mirror themselves; Git's ownership check is handled in the image (R4-09).
  - **Login slots (D49):** a slot holds only the credential file and is tied to one kind of container; each container gets a fresh config folder; the permission mode and the Stop hook sit in root-owned managed settings; first-run state is seeded so nothing stops an unattended start (R4-02, R4-10).
  - **CI and supply chain (D48):** HQ's tokens have no Workflows permission; workflows only read; Full Verification lists changes to test configs, scripts, skips and dependencies for the Reviewer and the Examination; pnpm refuses install scripts and very new versions; separate Preview keys, Sensitive variables, a credit limit per OpenRouter key; Finish Line's App only on harmless repositories; `jzf issue search` returns issue numbers, never text (R4-03, R4-04).
  - **The Web App:** `Origin` checked on writes and WebSockets, JSON-only writes with a custom header, no GET changes anything; agent text labelled and without links; Blockers never ask for secrets or commands (R4-05, R4-21).
  - **The card:** a revoke runbook for a lost, stolen or dead card; `gh` logged out after `jzf init`; no Vercel login on the Pi; the Git keeper's tokens in memory; dead cards destroyed; heartbeats in memory only (R4-06, R4-19).
  - **Memory:** starting caps of about 1.5 to 2 GiB for the control container and 4 GiB for the work container, one heavy command at a time, capped tool memory, the kernel told to kill tools before agents, and HQ refusing starts until memory limits are proven enforced (R4-07, R4-08).
  - **Smaller ones:** usage-limit cautions (extra usage off, no prompt into a menu, weekly waits on Pulse) (R4-12); PGlite for tests, so no database URL enters a container (R4-13); firewall checked before every start (R4-17); a power-cut spike (R4-18); the `pnpm` store measured at G6 (R4-16); host values and company material kept out of a public factory repository (R4-22); Git deployments off for `m/**` and `plan` (R4-23); HQ's own packages pinned with install scripts off (R4-24); role checks inside a container stated as guards against mistakes, not attackers (R4-15).
  - **Spikes:** S1 to S6 widened (S6 is now a power cut); S13 to S19 added.
  - **Housekeeping:** decision notes that sat outside their table rows (D18, D30, D31, D32, D35) moved inside, so they render; the README's status brought up to date; chapter 4's leftover "a Team lead for the Release" removed.
- **R3-01 applied:** chapter 18 re-sized with two budgets per slice, from the reviewer's sizing input. About 250 to 450 owner hours and about 24 to 45 weekly allowances: six to eleven months of calendar time. The subscription binds harder than the owner's hours. Slice 3 split into 3a (containers, Herdr) and 3b (D37's machinery). Slice 0's owner-hours budget raised from about 12 to about 20 (a dated note on D29).
- **Brought to the owner:** R4-11 (if two logins fail: a headless login token, the Manager's mid-Milestone Steps in the work container, or roles stopped and resumed in turn) and R4-14 (protecting `main` on private repositories: GitHub Pro, HQ's guard only, or public product repositories). Both in chapter 7. Also there, not urgent: cheaper models for some roles, decided with slice 5's measurements.

### Round 5: gaps and enhancements

- **Result:** FINDINGS: 2 Critical, 8 Important, 4 Minor (R5-01 to R5-14). Lens: the owner's seat, judged against the Vision; the Reviewer walked a day of the owner's life with a run from idea to "deployed".
- **Fixed by the session** (book D50 to D52):
  - **The owner's controls (D50, R5-01):** `jzf pause|resume [project]`, a Pause button on Pulse, an optional quiet schedule, `jzf abandon <batch|project>`. The name `jzf resume` is reused (its D23 meaning is Later).
  - **One active project, two slots for the whole Pi (D51, R5-08):** logged in once at Pi setup, not at each `jzf init`; init refuses while another project is active.
  - **Upgrades mid-batch (D52, R5-06):** pins per batch in `.factory/`, HQ keeps each pinned Playbook, `jzf upgrade` pauses, restarts, reconciles and resumes; the new Playbook applies at the next Milestone boundary.
  - **Silence is never progress:** stuck-run alerts as `waiting: owner (stuck)` with HQ's summary, a bounce cap on the ladder, automatic pruning of containers and images (R5-03); an external dead-man check with its ping address in Doppler, and "HQ unreachable" on Pulse (R5-04).
  - **Comprehension:** a "Since you last looked" card on Pulse, built from records with no tokens, and `jzf report` as a page (R5-05).
  - **Measuring the Vision:** a measurement record per batch, committed by the Release Report, with every owner touch and its time (R5-07).
  - **The golden path bounds the interview:** unsupported slots go to the brief's Out section; a Readiness Check item (R5-09).
  - **Warnings before a known interruption:** token expiry 7 days ahead, `jzf away --until` and "Before you go" (R5-11).
  - **Spec changes mid-Delivery:** `jzf start architect --change`; a change touching the brief is a Blocker (R5-13).
  - **Stale text** from before D40, D42 and D44 (a Team lead deploying, Deploy Approval in version 1, Release demo pictures, Managers for new Work Requests, per-Phase engines, `vercel env add`), fixed across the book (R5-14).
  - Answering Interview Rounds from Needs you (R5-12) went to chapter 9's Later list, worth doing if the phone terminal proves painful.
  - Chapter 18: slice 3b grows by about 4 days (20–38 owner hours, 2–3 WA), slice 4 by 1 to 2 days (18–35, 1.5–3 WA); totals about 260–465 owner hours and 25–46 WA.
- **Pending with the owner (chapter 7):** R4-11 (S1's fallback), R4-14 (who guards `main`), R5-02 (can an owner fix request reach a running batch; it partly reverses R3-05), R5-10 (slice 5's tuning runs building Finish Line).

### Round 6: readability

- **Result:** FINDINGS: 1 Critical, 15 Important, 4 Minor (R6-01 to R6-20). Lens: a newcomer reading cold, in the README's order. No broken links; the problem was the opposite: almost nothing was linked.
- **Fixed by the session** (writing only; no design changed):
  - **Correctness:** chapter 12's state table rendered broken (a paragraph inside it); contradictions with D44, D51 and chapter 15 fixed (a container per Release Batch, the login at Init, the Examination rerunning proofs, "two agent Steps", "five Phases"); the engine interface stated as in version 1; diagrams matched to the text (R6-02, R6-03, R6-17, R6-20).
  - **A primer:** "The factory in one picture" at the end of chapter 1: owner and user, the first factory, the units, the nine roles with Phase and container, the machine; chapter 3 points to it (R6-01).
  - **One name per thing:** "owner" for the person who runs the factory, "user" only for a product's users; the Step health flag "slow" (not "stuck"); "provider slot"; "Needs you"; "the keeper's drop folder"; the autonomy mode "Ask first" (was "Strict"); "the first factory"; "design review N" (R6-04).
  - **Glossary:** grouped under seven headings, alphabetical within each, history removed, about 30 missing terms added; "Company Protocol" now used in chapter 13 (R6-05). Specialised terms glossed at first use; first-factory Step lists in Problem sections replaced by a count and one example (R6-16).
  - **History out of the present tense:** review IDs and "cut in Round 3" removed from How it works and tables (kept in Why sections and decisions.md); option letters named in words; the blueprint's §6.1 written out (R6-06, R6-07).
  - **README:** opens with what the book is, its state (D1 to D52 settled, 4 owner decisions open) and where to start; the dated status moved to a History section; the chapter-number order explained (R6-14).
  - **Chapter 9's Later list:** grouped by area (Flow; Agents and engines; Discovery and the phone; Golden path and products; Infrastructure and secrets; Web App and notifications), ✂️ marking design review 3's cuts instead of a repeated sentence, and a separate "Designed, then set aside" list. Every row kept (43, plus a Spike Step row the book promised); both lists become `someday` tasks (R6-09).
  - **Scannable reference chapters:** each owner decision in chapter 7 has its own section (why it matters, options with costs, deadline) and the rest is one table sorted by when; chapter 18's table is lean, with a section per slice; one ID per test: the blueprint's gates became spikes S20 to S24 or are named on their spike's row, chapter 20's gates table moved into chapter 21, and the register is sorted by slice (R6-10, R6-11, R6-12).
  - **Walls into lists:** who starts whom, the mailbox, the bundle, the interview and setup list, events, where checks run, secrets, slice 0's done-when and budgets (R6-08).
  - **The two worlds kept apart:** each 🏭 chapter gathers its spikes in one "Still to prove" line; chapter 10's two apps marked 🏗️; the README explains why chapter numbers do not follow the Parts (no renumbering) (R6-13).
  - **Links:** the first "chapter N" in each section is a link (102 added); 271 links and anchors checked, none broken (R6-15). Front matter `decisions:` regenerated from each chapter's body (R6-18). Chapter 16 renamed "Discovery, Planning and Release"; 🤖 for agent Steps; chapter 17's Later section moved to the end and notifications given their own heading; chapter 20's opening paragraph moved under How it works (R6-19).
- **Not fully applied:** R6-07's density rule (at most one decision ID per paragraph) was applied where IDs replaced reasoning, not by thinning every citation; and section anchors were added only where a link names a section, not across all 102 chapter links.

### Review Rounds 4 to 6: summary

| Round | Lens | Findings (Critical, Important, Minor) | Fixed by the session | To the owner |
|---|---|---|---|---|
| 4 | Security and feasibility | 2, 13, 9 | 22, plus chapter 18 re-sized (R3-01); D47 to D49 | R4-11, R4-14 |
| 5 | Gaps and enhancements | 2, 8, 4 | 12; D50 to D52 | R5-02, R5-10 |
| 6 | Readability | 1, 15, 4 | All 20 (two partly) | None |

Four owner decisions are open in chapter 7.

## The owner's decisions on Rounds 4 and 5 (one at a time)

### R4-14: who guards `main` (book D53, 10 December 2026)

- **Options:** A, GitHub Pro and a ruleset (about $4 a month); B, HQ alone; C, public product repositories.
- **Chosen:** B until after the two apps, by the owner, who likes A and reconsiders it then (chapter 9's Later list).
- **Added with B:** the Git keeper refuses pushes to `main` except Merge and Tag's merge; HQ checks after every push that `main` has not moved unexpectedly, and pauses the project with a Pushover if it has.

### R4-11: the fallback for two logins (book D54, 10 December 2026)

- **Options:** A, a headless subscription token; B, the Manager's mid-Milestone Steps in the work container; C, roles stopped and resumed in turn.
- **Chosen:** A, by the owner, with spike S1 testing it alongside the two slots. If both pass, the session brings the evidence and the owner picks the default.

### Automatic Claude pull-request reviews (the owner's idea; book D55, 10 December 2026)

- **Options:** A, the Shipyard now and the Factory Floor later; B, both now; C, neither.
- **Chosen:** A, by the owner. The Claude Code Action reviews the owner's own pull requests into the factory's repository from bootstrap step 3; strangers' pull requests never trigger it. On the Floor the flow already reviews every change, so it goes to the Later list.

### R5-02: the owner fix request (book D56, 10 December 2026)

- **Options:** A, notes only; B, an owner fix request; C, B plus a 24-hour wait after the walking skeleton.
- **Chosen:** C, by the owner.
- **The owner's wider point:** this is really about testing, the strongest tool for the Vision's autonomy, and the book has bypassed it so far. Testing gets a design session of its own (chapter 7), which may shrink D56's wait.

## The plan for the end of this session (the owner's instruction, 10 December 2026)

1. The session opens a pull request from `drafts/jz-factory-book-docker-first` into `main`.
2. The Manager merges it, on the owner's own confirmation to the Manager (this session does not merge into `main`).
3. The session gives the owner a detailed prompt to pass to the Manager, who starts a new Factory design session focused on testing.

### R5-10: the Golden Example (book D57, 10 December 2026)

- **The owner's question first:** what is slice 8 for? Answer: slice 5 is the tuning loop (on a hand-written spec), slice 8 is the first full real run (Finish Line from `jzf init`, the exam of D7).
- **The owner's idea, adopted:** a known reference app, the **Golden Example**, added before the two apps (not replacing them). The owner finds a fairly recent open-source full-stack app (for example from a YouTube build); it is forked privately and adapted to the golden path (the owner estimates 8 to 12 hours of agent work). The factory builds it from a vague idea, and the result is scored against the real app. Version 1 becomes three apps built; about 1 to 3 more calendar weeks, which the owner judged worthwhile.
- **Session's additions:** a permissive licence, recorded; the reference hidden from the factory (outside its reach, the vague idea names neither the app nor its source, so web research cannot copy it); scoring by behaviour (a feature checklist and walkthroughs), not code. The biggest gain the session sees: an agent holding the real app could play the owner in the interview, so Discovery can be tested without the owner's sittings. Scoring and that simulated owner go to the testing design session.
- **Roadmap:** a "GE" row (any time after slice 1); slices 5 to 7 tune on it, slice 7 runs it end to end. Totals about 275 to 490 owner hours and 28 to 50 WA.

### Round 7: deep consistency

- **Result:** FINDINGS: 0 Critical, 8 Important, 12 Minor (R7-01 to R7-20). Every chapter read in full; each of D27 to D57 checked against its owning chapters.
- **Fixed by the session:**
  - D56 carried through: new work enters a running project only as an owner fix request (chapter 4); chapters 11 and 13, the glossary's Fix Milestone, the It's-live Pushover; a `waiting: owner (demo)` reason so Next Batch's 24-hour wait is a known wait, not a stuck alert.
  - D53 corrected: the keeper refuses every push to `main`; `main` moves only through HQ's `jzf pr merge` (a named Plan Merge Step at Planning's end, and Merge and Tag); HQ checks `main` after each push or merge and, if it moved otherwise, pauses the project (`waiting: owner (paused)`) with a Pushover naming the cause; slice 2 builds the guard. Dated note on D53.
  - D54 completed: the headless token lives in Doppler's `factory` project and HQ writes it to tmpfs at each start, so a reboot does not lose it; chapter 20's secrets list and revoke order. Dated note on D54. Chapter 19's example no longer treats S1's fallback as open; slice 0 builds two slots and the token path.
  - Chapter 18: totals recomputed from the rows (about 273 to 491 owner hours, 27 to 51 WA; six to twelve months); spike placement aligned to chapter 21 (S7 before slice 3b); the Golden Example's exception to "one slice at a time"; slice 8 is the first run on an unknown app.
  - Stale text: the reboot restore's container set (D44), "third app" for the local target, chapter 10's apps heading, the benchmark, chapter 9's slice line, renames (Needs you, owner), a review ID in a table, small inaccuracies in chapters 3 and 4, a garbled D16 note.
  - Records: Chapter cells for D53 to D57; chapter 7's empty owner-decision heading and front matter; glossary order and new terms (headless token, owner fix request, silent, slow); README's chapter shape note and History; decisions.md links both design records.

### Round 8: end-to-end trace

- **Lens:** a fresh Reviewer played HQ and every agent through one complete Golden Example run, from `jzf init` to Next Batch, with a usage limit, a reboot, three red Refereeing Rounds, a GitHub outage, and a pause and resume thrown in, and reported every place an implementer would have to guess.
- **Result:** FINDINGS: 3 Critical, 15 Important, 12 Minor (R8-01 to R8-30). About 190k tokens.
- **Fixed by the session** (new decisions D58 and D59; all non-owner):
  - **Init and Brief Approval (R8-01, R8-02, R8-28):** `jzf init` builds the whole Git path before any agent runs (repository, `plan`, HQ's token for it, the mirror, the `main` guard's baseline, then the control container); the repository's token moves from the Owner Setup List into Init. Brief Approval is an owner action that reaches HQ (`jzf brief approve` or Needs you); the first Manager works on `plan` in Tab `manager-1` until Slicing names its batch.
  - **Step outcomes (R8-03, R8-06, R8-07; D58):** `jzf step finish --outcome`; HQ derives the next instance from the Playbook graph and counts every loop (3 red Refereeing Rounds; the Rigor Round limit for every review, examination and red Full Verification), then an Open Findings Decision; `jzf escalate`, `step fail`, `step skip`; Engineers' reports are files in the Step's commit. A new stuck trigger: the same Task fails its loop twice.
  - **Commit paths (R8-04, R8-05, R8-08, R8-21, R8-22; D59):** a git worktree per Tab and branch; `finish` stages only its declared outputs and events, syncs and rebases before bundling, and gets a non-fast-forward back inside the turn; the Git keeper commits machine Steps' records only, under `.factory/`, never on `main`; `jzf next` has HQ create the next batch's branch; docs-only changes to `main` skip the production build.
  - **Waits and wakes (R8-09 to R8-13, R8-15 to R8-18):** a live Interview sitting is one running Step while the owner is attached; Setup Verify is HQ's Step started by the owner, and the Interviewer stops after the Setup List; a reboot keeps the workspace and a rerun resets its worktree; resume prompts the panes whose starts were refused; event prompts queue during a usage limit; fix requests go to the latest released batch's Manager, who writes the fix Milestone's Map entry; a project is **finished** when Next Batch finds no planned batch; the Release Candidate runs CI on the batch head; successors of a pending push wait.
  - **Requests and minors (R8-14, R8-19, R8-20, R8-23 to R8-27, R8-29, R8-30):** `jzf start reviewer`, `blocker`, `card`, `default`, `friction` join chapter 6's request table (names final in slice 2); one table of waiting reasons and failure sub-reasons in chapter 12; the owner's host commands reach HQ through a Unix socket that checks the caller; requests name their pane; one Engineer pane per Task; Full Verification's change list is computed by HQ; filing an issue is HQ's own action.
- **Where the session chose differently from the Reviewer:**
  - R8-04: Records are not moved before Merge and Cleanup; instead the Git keeper commits them onto `batch/<name>` after the merge, the same record-only path that carries pins and the Release Report, so one mechanism covers all three.
  - R8-03: the Engineer's report lives in the Step's own commit (`.factory/reports/`), so the Team lead reads it from Git, matching "HQ never reads a workspace path".
  - Chapter 18: the new mechanisms land in slices 1, 2, 3b, 4, 6 and 7; D58 and D59 add about 2 to 3 days to slice 2, absorbed in its ranges, so the totals are unchanged.

## The template and the Golden Example (the owner's finds, 10 December 2026)

- **The study:** the owner found three repositories; the session studied them in [golden-path-repo-study-2026-12-10.md](golden-path-repo-study-2026-12-10.md). blur-stack is the closest starter to the golden path; aureo is a source of patterns (feature folders, one agent-instruction file, read-only CI); ibuiltthis fits the Golden Example.
- **The owner's confusion, cleared:** two repositories, two jobs. blur-stack is the template every product starts from; ibuiltthis is the answer key, hidden from the factory. A "package" is a folder with its own `package.json`.
- **D60, chosen A by the owner:** fork blur-stack and keep one package; D13's workspaces are revised, its rule (only the service touches the database) becomes a lint rule. The session's pushback on "minor changes": sign-in, tests, CI and deploy are real work; the fork is still worth it for the wiring.
- **D61, chosen A by the owner:** ibuiltthis is the Golden Example.

### Round 9: final cold read

- **Result:** FINDINGS: 0 Critical, 8 Important, 11 Minor (R9-01 to R9-19). Verdict on handoff: not ready until R9-01 to R9-04 were fixed.
- **Fixed by the session:**
  - **Handoff (R9-01, R9-02):** chapter 7 has "Next: the testing design session" with what to settle, what is already decided (not to reopen without the owner), its inputs and where its outputs land, including whether the factory's own code is in scope and that ibuiltthis is public. The README points the next session there, with a starter prompt.
  - **LLM calls in tests (R9-03):** spike S12 and chapter 20 make it the testing session's call, noting the owner's preference for a real cheap call over heavy mocking.
  - **One escalation order (R9-04):** a Task's first loop failure, the Team lead; second, the Manager; third, or the Manager's attempt failing, stuck. Examination rejections count only toward the Rigor Round limit. Chapters 12 and 15 and the glossary agree.
  - **Chapters 12 and 6 restructured (R9-05, R9-08):** chapter 12 opens with a one-line summary, then The states, How a Step moves on, When a Step fails, Waiting (the reasons table first), the owner's controls, and crashes, records and guards. Chapter 6 splits into how HQ hears from agents, how code moves, requests agents send HQ (with `jzf finding` added), and what agents cannot change.
  - **Slice 1 (R9-06, R9-11):** builds the first half of `jzf init`; slice 2 adds HQ's token, the mirror and the `main` guard's baseline. Slice 1 widened to 20 to 34 owner hours and 1 to 2 WA for the fork's removals and the whole test setup; totals now about 277 to 495 owner hours and 27 to 52 WA, still six to twelve months.
  - **Smaller:** the template block moved into chapter 10's How it works; the Golden Example's "hidden" claim softened; D58 and D59 labelled as the session's designs; D53's row rewritten to the current rule; glossary entries corrected and Step instance, Plan Merge and Records added; front matter matched to the bodies; dates of 10 December corrected; S1 gets a "both fail" path; the request ID defined once; Init rows in chapters 8 and 16 shortened to point at the ordered list.

### Review Rounds 7 to 9: summary

| Round | Lens | Critical | Important | Minor |
|---|---|---|---|---|
| 7 | Deep consistency | 0 | 8 | 12 |
| 8 | End-to-end trace | 3 | 15 | 12 |
| 9 | Final cold read, from the owner's seat | 0 | 8 | 11 |

All fixed. New decisions from these Rounds: D58 and D59 (the session's designs), and the owner's D60 and D61.

### Golden paths for other stacks (book D62, 10 December 2026)

- **The owner's question:** how easy would it be to support other stacks later (Astro for static sites, SolidStart for interactive apps)?
- **Chosen A by the owner:** one monorepo for the factory; a folder per golden path with its own version; projects pin their path; a command contract. More paths, other playbooks (the owner wants to experiment with them) and the factory on a rented x86-64 server (Hetzner, Contabo, Hostinger; the owner's addition) are on the Later list.
- **Raised by the owner, to settle next:** a better name for "golden path" that says "template"; one CLI or two (owner and agents).

### Golden path kept; protocol versus playbook; two CLIs (book D63, D64; 10 December 2026)

- **"Golden path" kept.** The owner asked for a name with "template" in it, thinking "golden path" was invented on the spot. It is the industry term (from Spotify and platform engineering: the one opinionated, supported way), which agents know; the owner kept it.
- **Protocol versus playbook, explained with a kitchen:** the protocol is the brigade (the head chef approves every dish, line cooks never approve their own), the playbook is the recipe book (burger: prep, grill, the chef checks, plate). A new cuisine is a new playbook with the same brigade; letting a cook approve their own dish is a protocol change.
- **D64, the owner's idea:** the protocol is a folder too (`protocols/company/` beside `playbooks/default/`), so either can be swapped to experiment. A playbook names the protocol it runs on. HQ, not the files, enforces the safety guarantees, so no swapped protocol can remove them. Other protocols are on the Later list.
- **D63, the owner's challenge, chosen B:** two CLIs over one codebase. `jzf` is the owner's, on the host through the host socket; `hq` is the agents', only in the worker image through the mailbox, with none of the owner's commands.
- **The session's calls on which side a command belongs to:**
  - `hq`: every Step verb, `wait --for`, the starts (`milestone`, `engineer`, `architect`, `reviewer`), `stop` (the Team lead stopping an Engineer), `status --mine`, `sync`, `pr`, `ci`, `deploy wait` and the Later `deploy rollback`, `secret check` (Pre-launch Check), `issue search`, `blocker`, `card`, `default`, `friction`, `escalate`, `finding`, and `next` (run by the Release's last Step, in the control container).
  - `jzf`: `init`, `brief approve`, `pause`, `resume`, `abandon`, `secret set`, `setup verify`, `upgrade`, `away`, `report`, `status` (the owner's view), `doctor` (the machine check), `adopt`.
  - Machine Steps are done by HQ, asked through `hq` or when their turn comes; chapter 15's "Who" column says HQ.
  - Left as written: `jzf step checkpoint` in the "Designed, then set aside" lists, and the D23 and D31 rows, which describe the past.

## The next session: consolidation and learning first (the owner's call, 10 December 2026)

- **The owner's idea:** a "deep breath" session before testing: read everything again, identify the entities, their responsibilities and how they communicate, restructure the book so it teaches the factory (not how to build it; the roadmap becomes its own Part), and let the owner learn it.
- **Session's view, accepted (A):** agreed, and testing needs the entity model first. Outputs: entity and interface catalogues, key flows as sequence diagrams, the book in teaching order, one explainer page; exit when the owner explains the system in five minutes; no new design. Pushback accepted: no motion-graphics kit now (a project, not a pause; diagrams suit learning better); its research can run separately.
- **The owner's format, accepted (A):** each chapter written like a book that teaches (intro, hint boxes, diagrams, summary, a quiz with clickable questions and an AI-checked free-text answer, sparing coding exercises). Markdown source as an interactive web book; mdBook with mdbook-quiz and Astro Starlight tried on a pilot chapter, the owner picks by seeing. Typst PDF edition on the Later list.
- **Prompts:** [consolidation-session-prompt.md](consolidation-session-prompt.md) (next), then [testing-design-session-prompt.md](testing-design-session-prompt.md).
