---
chapter: 18
title: Build roadmap for version 1
status: agreed
decisions: [D25, D28, D29, D37, D38, D40, D41, D44, D47, D48, D49, D50, D51, D52]
updated: 2026-12-10
---

# 18. Build roadmap for version 1

> 🏗️ **Shipyard**: how the factory itself is built and maintained.

## The problem

The owner's stated risk: projects left half finished, and too much put into version 1. A big design built bottom-up (every foundation first, the visible part last) is exactly how a project stalls: weeks of work and nothing to use. The roadmap has to give something usable at the end of every slice, and reach the finish line (D7: two hosted apps from `jzf init` to running) without growing.

## How it works

**The rules of the roadmap:**

- **Every slice ends with a demo** the owner can run or see, and is useful even if the next slice never happens.
- **One slice at a time** (the same rule as Finish Line: one active project).
- **Riskiest first:** what might not work at all is tried before what surely works.
- **The Later list stays closed** (chapter 9). A new idea during a slice goes there, not into the slice.
- **The factory's repository is built the traditional way** (chapter 11): the owner with Claude Code, context files and skills. So building it needs the owner's attention; the factory's own savings start only when it runs.

**The slices.** Each has two budgets (D29), sized after review Round 4 (R3-01):

- **Owner hours:** the owner's hands-on attention, including sittings and reviewing what agents produced.
- **Agent usage**, in **weekly allowances (WA):** one week of the owner's Claude plan. Assumed to be about one person driving Claude Code with Opus for a full-time week; not yet measured.

| # | Slice: what it builds | Demo at the end ("done when") | Owner hours | Agent usage | Riskiest part |
|---|---|---|---|---|---|
| 0 | **Tracer bullet through the Pi infrastructure** (chapter 19; D28): HQ stub, worker image, firewall, one login slot, a stub `jzf step finish` that hands a bundle to the Git keeper | From the phone, HQ starts a container whose Claude Code agent commits to a scratch repository; the Git keeper pushes it; the phone sees it; it survives a power cut | 16–28 (budget ~20) | 0.5–1 WA | Logins and first-run dialogs in a container (S1, S13); Herdr through `docker exec` (S2) |
| 1 | **Golden-path template and `jzf init`** (environment check, Init Questions, repository from the template; PGlite tests, dependency settings, read-only workflows, D48) | One command creates a repository that deploys a "hello" app to Vercel with Neon: Next.js as BFF, a Hono service mounted at `/api`, Drizzle, Better Auth sign-in, CI green | 16–30 | 1–1.5 WA | Better Auth through Hono inside Next.js on Vercel (cookies and callbacks per preview and production); Neon per preview branch (S9); PGlite (S18) |
| 2 | **Event log and HQ core**: event format; work records in Git and their cache; HQ's runtime SQLite (D30); the mailbox with `out/` and `in/`, read as hostile input (D31, D47); the Git keeper with mirrors, bundles and fast-forward pushes on `plan`, `batch/<name>` and `m/<id>` (D32, D38, D47); states and guards; Doppler for the factory's secrets (D35); batch pins recorded in `.factory/` (D52). Requests: `jzf step start`, `finish`, `wait`, `jzf sync`, `jzf finding`, `jzf status` | A hand-run, three-Step flow; `jzf status` shows the right state after killing HQ and restarting it; a request made while HQ is down is answered after the restart, once | 20–35 | 1.5–2.5 WA | `step finish` happening exactly once (commit, bundle, push, record, reply) across HQ crashes and GitHub outages; the mailbox under attack (S14) |
| 3a | **Containers and the Herdr adapter**: the two kinds of container (D44); login slots holding the credential only, with managed settings (D49); admission with caps, one active project (D51), memory limits and firewall checks; HQ pruning stopped containers and old images; Herdr through `docker exec`; observed states and the watchdog. Requests: `jzf start milestone`, `jzf start engineer`, `jzf stop`, `jzf doctor` | The Manager asks for M1; HQ creates M1's work container and starts the Team lead; the Team lead asks for an Implementer; HQ starts it in the same container; a runaway test is killed for memory and the agent survives | 25–40 | 1.5–2.5 WA | Reading idle, blocked and dialog states from a terminal screen; memory caps that hold (S15, S17) |
| 3b | **Keeping going without the owner (D37)**, after spike S7 decides standing roles or a fresh agent per Step (D41): HQ prompting a pane on an event; restoring standing roles after a reboot; the wake after a usage limit (D17); `waiting: owner` with Pushover; the failure ladder with its bounce cap; stuck-run alerts (about 1 day, review R5-03); the owner's controls, pause, resume, a quiet schedule and abandon (D50, about 1 to 2 days); token-expiry warnings and `jzf away` (half a day, R5-11); the dead-man check (an hour, R5-04); `jzf upgrade` (D52, about 1 day). Requests: `jzf wait --for`, `jzf status --mine`, `jzf start architect --change` | One agent is killed and resumed; the Pi is rebooted mid-Milestone and the Manager and Team lead carry on from their records; a real usage limit pauses and wakes them; the owner pauses from the phone and resumes; a firewall rule removed by hand produces one "stuck" Pushover | 20–38 (Round 5 added about 4 days) | 2–3 WA (S7 about 1) | A wake prompt landing in a dialog or a menu (S16); restoring a role that was mid-question |
| 4 | **Web App v1** (Pulse, Needs you, Run map; Origin checks and agent text labelled, chapter 17; Tailscale; D40; the Since you last looked card, `jzf report` as a page, "HQ unreachable", Pause and Resume, about 1 to 2 days from review Round 5). Request: `jzf report` | Slices 2 and 3's runs, watched, paused and answered from the owner's phone | 18–35 | 1.5–3 WA | The owner's taste iterations on a phone; live state across reconnects |
| 5 | **Playbook and Delivery** (Delivery's roles, chapter 15's Steps with Contract First, context packs from the mirror, pinned skills, finding records, Full Verification's change list, D48). Requests: `jzf ci run`, `ci wait`, `jzf pr open`, `pr merge` | One Milestone of a hand-written spec, built on the template by agents, with evidence and a merged pull request | 50–90 | 4–8 WA | The Playbook converging unattended: each tuning run of a Milestone costs about 0.3–0.6 WA, and 8 to 15 runs are plausible |
| 6 | **Discovery and Planning** (Interviewer, Interview Rounds bounded by the golden path's provider slots (review R5-09), Brief, Setup List and verify, Architect, spec and map with reviews). Requests: `jzf secret set`, `secret check`, `jzf setup verify` | From an idea, over SSH from the phone, to an approved Milestone Map | 30–55 | 2.5–4.5 WA | A spec good enough for unattended Delivery; every Discovery test costs the owner a real 30 to 60 minute sitting |
| 7 | **Release and Friction Triage** (the Manager runs the Release, D44; the Review stack, D43). The batch's measurement record (review R5-07). Requests: `jzf deploy wait`, `jzf issue search`, `issue file`, `jzf next` | The template's app released through the Steps of chapter 16, rolling forward when the smoke check fails; a friction card swiped right in the Review stack and filed upstream | 15–25 | 1–2 WA | Reading Vercel's deploys and logs on Hobby within its short log retention; a production smoke check without the test sign-in |
| 8 | **Finish Line**, run by the factory | Finish Line live; friction fixed in the factory's repository | 25–45 (2–3 of them sittings) | 3–6 WA (run 2–4, fixes 1–2) | The first real unattended run surfaces flow bugs together; S10 |
| 9 | **CVgen Studio**, run by the factory | CVgen Studio live: **version 1 is done** | 25–45 | 6–12 WA (run 5–10, fixes 1–2) | Typst on Vercel Functions (S11) |
| | **Total** | | **about 260–465** | **about 25–46 WA** | |

"Slice 3" elsewhere in the book means both 3a and 3b. Slice 3b is the budgeted cost of keeping standing roles (D41).

**What binds is the subscription, not only the owner.** At about 10 owner hours a week, the owner's column is 26 to 47 weeks; the agent column, at one weekly allowance a week, is 25 to 46 weeks. Both say six to eleven months of calendar time. The subscription binds harder, because the owner's own Claude Code work on the factory draws on the same allowance, and the weekly limits stretch calendar time beyond agent time; with five Opus agents at once, a week's allowance may last a day or two of factory running. Ways to shorten it:

- **Measure first.** Slice 5's first run gives a measured WA per Milestone; slices 8 and 9 are re-planned with it, not with these guesses.
- **Cheaper models for some roles.** Sonnet for the Implementer, Tester and Referee, decided with slice 5's measurements (chapter 7).
- **A second subscription or a higher plan.** The owner's money choice, raised only if the measurements show the allowance, not the design, is what keeps version 1 waiting.

The earlier sizes (S, M and L, about nine and a half weeks in all) were the design session's own guess before review Round 3 counted the work; they are replaced by the two budgets above.

**Slice 1's scope, exactly.** `jzf init <name>` runs the Environment Check (Node, pnpm, Git, `gh`; the Docker, worker-image and HQ checks arrive with slice 3), asks the Init Questions (chapter 8; the name comes from the argument), writes `.factory/project.yaml`, and creates the private repository from the project template (which ships inside the factory package), cloned into `./<name>`. Init commits the template and `.factory/project.yaml` and pushes them; the Vercel project is linked afterwards, so nothing deploys yet. It does not create the control container (slice 3) and starts no Interviewer (slice 6): it ends by printing the template's setup checklist. In slice 1 the owner does that checklist by hand, once: link the repository to a Vercel project with `vercel link` (which does not deploy; importing it in Vercel's dashboard would start a first deploy that fails until the variables below are set), add Neon through Vercel's Marketplace (or a Neon account directly, if that route fails), register a GitHub OAuth client, and set the Better Auth secret and the other environment variables in Vercel. Slice 6 turns the same checklist into the Owner Setup List, with `jzf secret set` into the product's Vercel project (D35, D40), and `jzf setup verify`. After the checklist, the owner's next push to `main` (or a redeploy in Vercel) deploys through Vercel's own Git integration; the Release Steps (slice 7) come later. The template signs in with GitHub by default; Google is a setting.

**Why slice 0 comes before slice 1 (D28):** the Docker-first design (D27) rests on gates no one has tested on the Pi (isolation, subscription login in a container, Herdr in containers, the phone reaching HQ). A failed gate changes the architecture; the template's risks do not. Slice 0 is the bootstrap's last step (chapter 19).

**Why slice 1 next:** it holds the riskiest unknowns of the golden path (Next.js, Hono, Better Auth and cookies in one Vercel project; Typst later for CVgen), and it is useful at once without the rest: the owner can build with the template and Claude Code the old way.

## Why this and not something else

- **Template first** (D25, until 9 December 2026): the golden path's unknowns were the riskiest part, until the Docker-first design (D27) brought gates that could change the architecture. Replaced by D28: slice 0 first.
- **HQ core first** (foundation first): clean, but the first demo would be a terminal state dump, and the golden path's unknowns would surface only in slice 5.
- **Web App first**: the most fun, but nothing to show in it yet.
- **One big build, then the first run**: the half-finished pattern the roadmap exists to prevent.

## Example

End of slice 1: on the Pi, `jzf init demo` asks the Init Questions (the name comes from the argument), creates `demo` on GitHub from the template and prints the setup checklist. The owner does the checklist in about fifteen minutes and pushes; two minutes later Vercel shows a URL where "Sign in with GitHub" works. Even if the owner stops there, every future project starts from that template.

## For visuals

- Eleven stepping stones (slices 0 to 9, with 3 split in two) across a river to an island labelled "two apps live", each stone with its demo written on it.
