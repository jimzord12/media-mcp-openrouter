---
chapter: 21
title: Spikes
status: draft
decisions: [D2, D17, D27, D30, D31, D32, D33, D37, D41, D44, D45, D47, D48, D49, D54]
updated: 2026-12-10
---

# 21. Spikes

> 🏗️ **Shipyard**: how the factory itself is built and maintained.

## The problem

A design review can reason about logic, consistency and security, but some questions only the real machine can answer: does Claude Code stay logged in inside a container, does Herdr work through `docker exec`, does a push work from a bundle. The design rests on such assumptions. Scattered across chapters, nobody could see at a glance what is still assumed, what each assumption holds up, and what happens if it is wrong.

## How it works

A **spike** is a small, bounded experiment that answers one unknown. This chapter is the register of every open spike (D45). Each row says what the assumption holds up (the decisions or chapters that fall if it fails) and, most important, what we do if it fails. A spike is run in the slice named, before the work that depends on it; its result is recorded here and the row is closed.

Spikes are grouped by the slice that runs them, so each slice's list is in one place. All are open on 10 December 2026; a spike's result is recorded in its row when it closes. The Pi research (the blueprint) called some of them gates, G0 to G11; each row names its gate.

### Slice 0: the tracer bullet

| # | Spike, and how it is tested | Pass when | If it fails | Holds up |
|---|---|---|---|---|
| S1 | **Claude Code stays logged in inside a container, unattended** *(the blueprint's G4)*. Test, two ways side by side: (1) two containers, each with its own slot, 48 hours, two restarts, then check what the slot holds; (2) two containers reading one headless token (`claude setup-token`), same run. Also record for the token: its permissions, its lifetime, how to revoke it, and whether the plan's terms allow this use | (1) No login asked again, and the slot holds the credential file only; (2) no login asked again, and the token works read-only in both | The headless token (D54). If both ways pass, the session brings the owner the evidence to choose the default; it does not pick alone. If both fail: stop, and bring the owner the two options D54 set aside (the Manager's mid-Milestone Steps in the work container; roles stopped and resumed in turn) | D27, the login slots (D37, D44, D49) |
| S2 | **Herdr works inside a container through `docker exec`: start, prompt, wait, read, events** *(the blueprint's G5)*. Test: Start an agent, prompt it, wait, read its state and events from the host; meet a dialog and a limit screen | Every call answers, with the right pane; HQ tells a dialog and a limit screen apart from idle | Run Claude Code directly in the container, without Herdr, through its own CLI | D27, D37 |
| S3 | **A container reaches the internet and nothing else** *(the blueprint's G3)*. Test: The blueprint's test matrix: the Pi (HQ's local port included), the home network, the tailnet, another container, IPv6; every host folder in [chapter 20](20-pi-infrastructure.md)'s list, including the slot and the mirror; the check again after a Docker and a Tailscale restart | Every forbidden path fails, every folder has exactly its access, the internet works | No unattended agent runs until it passes | The whole worker boundary (chapter 20) |
| S4 | **The Git keeper pushes an exact commit from a bundle, untouched by the workspace (D47)**. Test: An agent commits; the bundle carries a planted config, hook and alternates; the keeper fetches from the bundle into a fresh repository seeded from the mirror and pushes; a container clones from the read-only mirror owned by another user; a push that changes a workflow is refused (D48) | The push lands on the assigned branch only; nothing from the workspace runs; the clone works; the workflow push fails as `failed (workflow change)` | The keeper rebuilds the commit from its files and commits them itself | D32, D47 |
| S5 | **The phone reaches HQ over Tailscale Serve, with the identity header, on mobile data** *(the blueprint's G7)*. Test: Open the HQ stub from the phone, off home Wi-Fi; try a spoofed header from another device; from a page on another site, try a write and a WebSocket to HQ | It works for the owner only; the cross-site write and WebSocket are refused | The Web App waits; the owner uses SSH until fixed | D33 |
| S6 | **The Pi comes back after a power cut: HQ restarts, the containers are recreated, the state is the same** *(the blueprint's G0, G1)*. Test: Pull the plug mid-run, twice (there is no battery backup); then a clean reboot | Same state, no lost acknowledged work; if Docker's own files break, the recovery is written into the runbook | Recover by hand and record what broke | D30, D37 |
| S13 | **A fresh container starts Claude Code with no dialog, in the chosen permission mode, and the managed Stop hook and settings cannot be changed by an agent** *(the blueprint's G4)*. Test: A new container from the image; an agent tries to edit the hook and the mode | No dialog at start; the agent's edits fail | Seed the first-run state at each start from HQ; stop for a human at first run | D49, the engine gate ([chapter 6](06-reporting-and-enforcement.md)) |
| S15 | **Memory: a standing Team lead over 8 hours, plus one Contract First Task's tools in a capped container** *(slices 0 and 3)*. Test: Measure memory over time; push the container past its cap | The caps in [chapter 4](04-running-agents.md) hold with a reserve; the kernel kills the tool, not the agent | Raise the work container's cap and lower the number of Engineers | The caps (chapter 4) |
| S16 | **A real usage limit: HQ reads the reset time, the wake prompt resumes the agent without picking a menu option, and extra usage is off** *(slices 0 and 3)*. Test: Seen once in slice 0; built and tested in slice 3 | The agent resumes with its turn intact; no option selected; no extra billing | Wake by restarting the agent with its resume pack | D17 |
| S17 | **Raspberry Pi OS enforces containers' memory limits** *(the blueprint's G1)*. Test: `docker info` shows memory-limit support; a test container over its limit is killed for memory | Both true | Turn the memory controller on at boot (a runbook step) and test again | The caps (chapter 4) |
| S19 | **Revoking a stolen Claude Code login**. Test: Revoke one slot's login from the owner's account | The copied credential stops working; how long it takes is recorded | Record the gap and change the password as the runbook's step | The card-loss runbook (chapter 20) |
| S20 | **Every tool in the worker image runs natively on ARM64** *(the blueprint's G2)*. Test: Build the image on the Pi; run each tool once | All run, none emulated | Replace the tool, or build it for ARM64 | The image |

### Slice 1: the template

| # | Spike, and how it is tested | Pass when | If it fails | Holds up |
|---|---|---|---|---|
| S9 | **Neon through Vercel's Marketplace**. Test: Link a Neon database to a Vercel project from the Marketplace | Migrations run in the build | A Neon account directly | The golden path ([chapter 10](10-golden-path.md)) |
| S18 | **PGlite runs the template's Drizzle tests in the container and on CI**. Test: The template's database tests on PGlite, on ARM64 and on CI | They pass with the production migrations | A throwaway Postgres container on the work container's own network, no secret | Tests with no database secret (chapter 10) |

### Slice 2: HQ core

| # | Spike, and how it is tested | Pass when | If it fails | Holds up |
|---|---|---|---|---|
| S14 | **The mailbox survives hostile input**. Test: A link, a pipe, a huge sparse file, a path-traversal request ID, a flood of requests in `out/` | HQ rejects each, records it, and keeps serving the other containers | Fix HQ's reader before slice 2 relies on it | D31, D47 |
| S23 | **Crashes, reboots and outages lose nothing acknowledged; the Manager and a Team lead resume from records alone after a reboot** *(the blueprint's G9)* *(slices 2 and 3)*. Test: Kill HQ, reboot the Pi and cut GitHub off at chosen moments of a run | No acknowledged work lost; both roles carry on | Fix the restore before unattended runs | D30, D37 |

### Before and during slice 3: containers and keeping going

| # | Spike, and how it is tested | Pass when | If it fails | Holds up |
|---|---|---|---|---|
| S7 | **Standing roles or a fresh agent per Step (D41)** *(before slice 3b)*. Test: Both models on one small scenario. Edges: a question escalated twice; a reboot mid-question; two questions at once; a usage limit while a Team lead waits; a role's log past a context window | One model handles every edge with less machinery | Keep the standing roles (the default) | D2, D37 |
| S8 | **Herdr's own resume after a reboot**. Test: Reboot with agents live | Sessions come back, or `jzf status --mine` restores them | Rely on the restore prompt only | D37's restore |
| S21 | **Independent clones per container and a warm `pnpm` cache work; bytes written to the card per install are measured** *(the blueprint's G6)*. Test: A work container installs the template twice | The second install is fast; the bytes written are recorded | Put the store and the workspace under one mount, or accept copying knowingly | Card wear, install time |

### Slice 5 and after

| # | Spike, and how it is tested | Pass when | If it fails | Holds up |
|---|---|---|---|---|
| S22 | **HQ asks for CI runs and reads their results** *(the blueprint's G8)*. Test: `jzf ci run` and `ci wait` on the template | The result matches the run on GitHub | Poll GitHub's API from HQ on a timer | Full Verification, the Release |
| S24 | **Load and operations: more agents at once; secret rotation, bounded logs** *(the blueprint's G10, G11)* *(slice after 5)*. Test: More Engineers at once; rotate a secret; fill the logs | The caps hold; rotation needs no restart of a run; logs stay bounded | Keep version 1's caps | After version 1's single work container |

### Slices 8 and 9: the two apps

| # | Spike, and how it is tested | Pass when | If it fails | Holds up |
|---|---|---|---|---|
| S10 | **A GitHub App's client ID and secret serve Better Auth's "Sign in with GitHub"**. Test: The walking skeleton signs in | Sign-in works with the App's credentials | A separate OAuth app | Finish Line ([chapter 10](10-golden-path.md)) |
| S11 | **Typst compiles inside a Vercel Function** *(slice 9)*. Test: The walking skeleton renders one CV | It fits the function's size and time limits | Render on a separate small service | CVgen Studio (chapter 10) |
| S12 | **If the testing design session keeps real LLM calls in tests ([chapter 7](07-open-questions.md#next-the-testing-design-session)): OpenRouter's free-model limits are enough for them**. They run only on CI, with a capped test key, never in a container. Test: A day of the test suite | No limit hit | A paid test key with a hard cap | The products' AI features |

Products have their own spikes too: the **walking skeleton** (chapter 10) proves each app's riskiest parts first. This chapter links to it; it does not copy it.

## Why this and not something else

- **Facts to verify in [chapter 7](07-open-questions.md)** (until 10 December 2026): one long table cell, with no "holds up" or "if it fails".
- **Gates in [chapter 20](20-pi-infrastructure.md) and spikes here** (until design review 6): two numbering systems for one set of tests. The gates are now spikes S20 to S24 and the rows that name a gate.
- **A Spike Step in the factory's product flow** (weighed in D45): products already get the walking skeleton; a general Spike Step is on the Later list.

## Example

Slice 0, spike S1. Two containers run for two days; on the second restart one asks for a login again. The run with the headless token passes, so the factory uses it (D54). The result goes into this row, [chapter 4](04-running-agents.md) is updated with the chosen option, and slice 3 is planned with it from the start.

## For visuals

- A wall of sticky notes, each a question with a red or green dot; behind each note, a thread to the decisions it holds up, and a dashed arrow to its fallback.
