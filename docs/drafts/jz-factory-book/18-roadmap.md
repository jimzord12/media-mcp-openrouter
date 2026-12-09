---
chapter: 18
title: Build roadmap for version 1
status: proposed
decisions: [D25]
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
| 1 | **Golden-path template and `jzf init` (environment check, questions, repository from the template)** | One command creates a repository that deploys a "hello" app to Vercel with Neon: Next.js as BFF, a Hono service mounted at `/api`, Drizzle, Better Auth sign-in, CI green | M |
| 2 | **Event log and HQ core** (event format, `jzf step start` and `finish`, the one commit path, the libSQL projection, states and guards, rebuild from Git) | A hand-run, three-Step flow; `jzf status` shows the right state after killing HQ and restarting it | M |
| 3 | **Herdr adapter, watchdog and clock** (agents as panes, observed states, silent detection, waking after a usage limit or a reboot) | A Manager starts a Team lead and an Implementer in panes; one is killed and resumed; a faked usage limit pauses and wakes them | M |
| 4 | **Web App v1** (Pulse, Needs you, Run map, Agents; Pushover; Tailscale) | Slices 2 and 3's runs, watched and answered from the owner's phone | M |
| 5 | **Playbook and Delivery** (the ten roles, chapter 15's Steps, context packs, pinned skills, finding records) | One Milestone of a hand-written spec, built on the template by agents, with evidence and a merged pull request | L |
| 6 | **Discovery and Planning** (Interviewer, Interview Rounds, Brief, Setup List and verify, Architect, spec and map with reviews; detached mode for cloud sessions) | From an idea, on the phone, to an approved Milestone Map | L |
| 7 | **Release, Feedback and Friction Triage** | The template's app released through the Steps of chapter 16; a friction issue filed upstream | M |
| 8 | **Finish Line**, run by the factory | Finish Line live; friction fixed in the factory's repository | the test |
| 9 | **CVgen Studio**, run by the factory | CVgen Studio live: **version 1 is done** | the test |

S is a few days, M about a week, L about two weeks, of the owner with Claude Code.

**Why slice 1 first:** it holds the riskiest unknowns of the golden path (Next.js, Hono, Better Auth and cookies in one Vercel project; Typst later for CVgen), and it is useful at once without the rest: the owner can build with the template and Claude Code the old way.

## Why this and not something else

- **HQ core first** (foundation first): clean, but the first demo would be a terminal state dump, and the golden path's unknowns would surface only in slice 5.
- **Web App first**: the most fun, but nothing to show in it yet.
- **One big build, then the first run**: the half-finished pattern the roadmap exists to prevent.

## Example

End of slice 1: on the Pi, `jzf init demo` asks five questions, creates `demo` on GitHub from the template, and two minutes later prints a Vercel URL where "Sign in with GitHub" works. Even if the owner stops there, every future project starts from that template.

## For visuals

- Nine stepping stones across a river to an island labelled "two apps live", each stone with its demo written on it.
