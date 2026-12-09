---
chapter: 18
title: Build roadmap for version 1
status: agreed
decisions: [D25, D28, D29]
updated: 2026-12-09
---

# 18. Build roadmap for version 1

## The problem

The owner's stated risk: projects left half finished, and too much put into version 1. A big design built bottom-up (every foundation first, the visible part last) is exactly how a project stalls: weeks of work and nothing to use. The roadmap has to give something usable at the end of every slice, and reach the finish line (D7: two hosted apps from `jzf init` to running) without growing.

## How it works

**The rules of the roadmap:**

- **Every slice ends with a demo** the owner can run or see, and is useful even if the next slice never happens.
- **One slice at a time** (the same rule as Finish Line: one active project).
- **Riskiest first:** what might not work at all is tried before what surely works.
- **The Later list stays closed** (chapter 9). A new idea during a slice goes there, not into the slice.
- **The factory's repository is built the traditional way** (chapter 11): the owner with Claude Code, context files and skills. So building it needs the owner's attention; the factory's own savings start only when it runs.

**The slices:**

| # | Slice | Demo at the end ("done when") | Size |
|---|---|---|---|
| 0 | **Tracer bullet through the Pi infrastructure** (chapter 19; D28) | From the phone, HQ starts a container whose Claude Code agent commits to a scratch repository; CI runs; the phone sees it live; it survives a reboot | S, within two budgets: ~12 owner hours and ~1 weekly allowance of agent usage (D29) |
| 1 | **Golden-path template and `jzf init` (environment check, questions, repository from the template)** | One command creates a repository that deploys a "hello" app to Vercel with Neon: Next.js as BFF, a Hono service mounted at `/api`, Drizzle, Better Auth sign-in, CI green | M |
| 2 | **Event log and HQ core** (event format, `jzf step start` and `finish`, the one commit path, the libSQL projection, states and guards, rebuild from Git) | A hand-run, three-Step flow; `jzf status` shows the right state after killing HQ and restarting it | M |
| 3 | **Herdr adapter, watchdog and clock** (agents as panes, observed states, silent detection, waking after a usage limit or a reboot) | A Manager starts a Team lead in a pane, which starts an Implementer in another; one is killed and resumed; a faked usage limit pauses and wakes them | M |
| 4 | **Web App v1** (Pulse, Needs you, Run map, Agents, Decisions, Findings and costs; Pushover; Tailscale) | Slices 2 and 3's runs, watched and answered from the owner's phone | M |
| 5 | **Playbook and Delivery** (Delivery's roles, chapter 15's Steps, context packs, pinned skills, finding records) | One Milestone of a hand-written spec, built on the template by agents, with evidence and a merged pull request | L |
| 6 | **Discovery and Planning** (Interviewer, Interview Rounds, Brief, Setup List and verify, Architect, spec and map with reviews; detached mode for cloud sessions) | From an idea, on the phone, to an approved Milestone Map | L |
| 7 | **Release, Feedback and Friction Triage** | The template's app released through the Steps of chapter 16; a friction issue filed upstream | M |
| 8 | **Finish Line**, run by the factory | Finish Line live; friction fixed in the factory's repository | the test |
| 9 | **CVgen Studio**, run by the factory | CVgen Studio live: **version 1 is done** | the test |

M is about a week, L about two weeks, of the owner with Claude Code.

**Slice 1's scope, exactly.** `jzf init <name>` runs the Environment Check (Node, pnpm, Git, `gh`; the Herdr and engine checks arrive with slice 3), asks the Init Questions (chapter 8; the name comes from the argument), writes `.factory/project.yaml`, and creates the private repository from the project template (which ships inside the factory package), cloned into `./<name>`. Init commits the template and `.factory/project.yaml` and pushes them; the Vercel project is linked afterwards, so nothing deploys yet. It does not create a Herdr Workspace (slice 3) and starts no Interviewer (slice 6): it ends by printing the template's setup checklist. In slice 1 the owner does that checklist by hand, once: link the repository to a Vercel project with `vercel link` (which does not deploy; importing it in Vercel's dashboard would start a first deploy that fails until the variables below are set), add Neon through Vercel's Marketplace (or a Neon account directly, if that route fails), register a GitHub OAuth client, and set the Better Auth secret and the other environment variables in Vercel. Slice 6 turns the same checklist into the Owner Setup List with `jzf secret set` and `jzf setup verify`. After the checklist, the owner's next push to `main` (or a redeploy in Vercel) deploys through Vercel's own Git integration; the Release Steps (slice 7) come later. The template signs in with GitHub by default; Google is a setting.

**Why slice 0 comes before slice 1 (D28):** the Docker-first design (D27) rests on gates no one has tested on the Pi (isolation, subscription login in a container, Herdr in containers, the phone reaching HQ). A failed gate changes the architecture; the template's risks do not. Slice 0 is the bootstrap's last step (chapter 19).

**Why slice 1 next:** it holds the riskiest unknowns of the golden path (Next.js, Hono, Better Auth and cookies in one Vercel project; Typst later for CVgen), and it is useful at once without the rest: the owner can build with the template and Claude Code the old way.

## Why this and not something else

- **HQ core first** (foundation first): clean, but the first demo would be a terminal state dump, and the golden path's unknowns would surface only in slice 5.
- **Web App first**: the most fun, but nothing to show in it yet.
- **One big build, then the first run**: the half-finished pattern the roadmap exists to prevent.

## Example

End of slice 1: on the Pi, `jzf init demo` asks the Init Questions (the name comes from the argument), creates `demo` on GitHub from the template and prints the setup checklist. The owner does the checklist in about fifteen minutes and pushes; two minutes later Vercel shows a URL where "Sign in with GitHub" works. Even if the owner stops there, every future project starts from that template.

## For visuals

- Nine stepping stones across a river to an island labelled "two apps live", each stone with its demo written on it.
