# Decisions

One row per decision. Chapters cite these numbers. The conversation behind each is in the [design record](../machinery-and-harness-design-2026-12-08.md).

| # | Date | Decision | Options weighed | Chosen | Chapter |
|---|---|---|---|---|---|
| D1 | 8 Dec 2026 | Do we build a Factory Harness that wraps the agents? | Observer; conductor; observer first | No harness of our own. Herdr plus Claude Code or Codex is the harness | [2](02-constraints.md) |
| D2 | 8 Dec 2026 | Who drives the flow? | An agent; Factory HQ | An agent (the Manager) now; HQ later | [3](03-components.md) |
| D3 | 8 Dec 2026 | Where does the durable state live? | SQLite on the machine; event log in Git; Turso as the truth; Git as the truth with a libSQL cache and optional sync | Git as the truth, libSQL cache, optional cloud sync; private product repositories first | [5](05-state-and-durability.md) |
| D4 | 8 Dec 2026 | How do factory units map to Herdr? | Workspace per Release Batch, Tab per Milestone; Workspace per product, Tab per Release Batch | Workspace per Release Batch, Tab per Milestone, Pane per agent (Engineers too) | [4](04-running-agents.md) |
| D5 | 8 Dec 2026 | Is `jzf step finish` the only way to commit on a factory branch? | Yes, Git hooks refuse others; no, a check reports drift | Yes | [6](06-reporting-and-enforcement.md) |
| D6 | 8 Dec 2026 | What does the user approve before leaving the first sitting? | Nothing; a one-page Product Brief; the full spec | The one-page Product Brief | [8](08-lifecycle.md) |
| D7 | 8 Dec 2026 | Where is version 1's line? | Two greenfield apps with the cuts of chapter 9; the same with items moved back; one app | Two greenfield web apps, one small and one medium, from init to deployed, with the cuts of chapter 9 | [9](09-version-1-scope.md) |
| D8 | 8 Dec 2026 | Which two apps does version 1 build? | The owner's own two ideas; the co-founder's two suggestions | The owner's own: two unfinished repositories, read for the idea only and rebuilt from scratch (CVgen as the medium app; the small one is D9) | [10](10-golden-path.md) |
| D9 | 8 Dec 2026 | What is the small app? | AI Video Maker cut to its pre-production part; AI Video Maker whole; another repository | The Video Brief Planner, as a personal local app. Replaced by D12 on the same day |
| D10 | 8 Dec 2026 | How do users of a hosted app sign in? | Google sign-in only; email and password with email; magic link | Social sign-in only (Better Auth); Google for CVgen Studio. Widened to a provider per app: Google for CVgen Studio, GitHub for Finish Line |
| D11 | 8 Dec 2026 | How does a local app reach the user's own AI subscription? | App on the host, Docker for services, AI through the user's own CLI; everything in Docker; API keys only | App on the host, Docker for services, AI through the user's own CLI. Moved to Later with the local target by D14 | [10](10-golden-path.md) | [10](10-golden-path.md) | [10](10-golden-path.md) |
| D12 | 8 Dec 2026 | What is the small app, after the Video Brief Planner was dropped? | Finish Line; Decision Journal; Subscriptions Watch; Learn Cards | Finish Line, with read-only GitHub API through the user's `gh` login | [10](10-golden-path.md) |
| D13 | 8 Dec 2026 | Where does the backend logic live, and in what? | Next.js as the whole backend; Next.js as BFF plus Fastify, Hono or Elysia | Next.js as BFF only, plus a Hono service on Node (owner chose the split, left the framework to the co-founder) | [10](10-golden-path.md) |
| D14 | 8 Dec 2026 | Is Finish Line hosted, and what happens to the local target? | Hosted, local target to Later; hosted and keep local; keep Finish Line local | Hosted; the local target moves to Later (a possible third app) | [10](10-golden-path.md) |
| D15 | 8 Dec 2026 | What are the Phases? | Discovery, Planning (with Decomposition inside), Delivery, Release, Feedback, Repair outside product runs; the old five with owner gates removed | The new map; friction triaged by the Manager at the end of each Release and forwarded as GitHub issues to the factory's repository, which is built the traditional way |
| D16 | 8 Dec 2026 | Does the Manager file friction issues itself? | Files them itself and reports; recommends and waits for the user's yes | Files them itself; the Release report lists what was forwarded and dropped |
| D17 | 8 Dec 2026 | May HQ wake agents after a usage window or a reboot? | HQ wakes them; only the Manager wakes agents | HQ wakes them: a clock only, no decisions |
| D18 | 8 Dec 2026 | Which roles exist? | Ten roles (chapter 13); keep all 13 | Open | [13](13-roles.md) | [12](12-states.md) | [11](11-phases.md) | [11](11-phases.md) |

Also settled, without a numbered decision: the tick is a Step (one commit and push each); engines are set per Phase and Stage with an optional role override, not per Step; the Manager is started with a Release Batch; the walking skeleton comes first; version 1 has one Release target, hosted; the interview researches on the web; the user is told to expect a second sitting during the walking skeleton; ideas that are not needed for version 1 wait until version 1 has been built and tested on at least 2 apps.
