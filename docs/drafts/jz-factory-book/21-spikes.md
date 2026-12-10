---
chapter: 21
title: Spikes
status: draft
decisions: [D28, D41, D45, D47, D49]
updated: 2026-12-10
---

# 21. Spikes

> 🏗️ **Shipyard**: how the factory itself is built and maintained.

## The problem

A design review can reason about logic, consistency and security, but some questions only the real machine can answer: does Claude Code stay logged in inside a container, does Herdr work through `docker exec`, does a push work from a bundle. The design rests on such assumptions. Scattered across chapters, nobody could see at a glance what is still assumed, what each assumption holds up, and what happens if it is wrong.

## How it works

A **spike** is a small, bounded experiment that answers one unknown. This chapter is the register of every open spike (D45). Each row says what the assumption holds up and, most important, what we do if it fails. A spike is run in the slice named, before the work that depends on it; its result is recorded here and the row is closed.

| # | Spike | Holds up | Test | Pass when | If it fails | Slice | Status |
|---|---|---|---|---|---|---|---|
| S1 | Claude Code stays logged in inside a container, unattended (gate G4) | D27, the login slots (D37, D44, D49) | Two containers, each with its own slot, 48 hours, two restarts; check what the slot holds afterwards | No login asked again; the slot holds the credential file only | The owner's open decision in chapter 7 (review R4-11): a headless login token, the Manager's mid-Milestone Steps in the work container, or roles stopped and resumed in turn | 0 | Open |
| S2 | Herdr works inside a container through `docker exec` (gate G5): start, prompt, wait, read, events | D27, D37 | Start an agent, prompt it, wait, read its state and events from the host; meet a dialog and a limit screen | Every call answers, with the right pane; HQ tells a dialog and a limit screen apart from idle | Run Claude Code directly in the container, without Herdr, through its own CLI | 0 | Open |
| S3 | A container reaches the internet and nothing else (gate G3) | The whole worker boundary (chapter 20) | The blueprint's test matrix: the Pi (HQ's local port included), the home network, the tailnet, another container, IPv6; every host folder in chapter 20's list, including the slot and the mirror; the check again after a Docker and a Tailscale restart | Every forbidden path fails, every folder has exactly its access, the internet works | No unattended agent runs until it passes | 0 | Open |
| S4 | The Git keeper pushes an exact commit from a bundle, untouched by the workspace (D47) | D32, D47 | An agent commits; the bundle carries a planted config, hook and alternates; the keeper fetches from the bundle into a fresh repository seeded from the mirror and pushes; a container clones from the read-only mirror owned by another user; a push that changes a workflow is refused (D48) | The push lands on the assigned branch only; nothing from the workspace runs; the clone works; the workflow push fails as `failed (workflow change)` | The keeper rebuilds the commit from its files and commits them itself | 0 | Open |
| S5 | The phone reaches HQ over Tailscale Serve, with the identity header, on mobile data (gate G7) | D33 | Open the HQ stub from the phone, off home Wi-Fi; try a spoofed header from another device; from a page on another site, try a write and a WebSocket to HQ | It works for the owner only; the cross-site write and WebSocket are refused | The Web App waits; the owner uses SSH until fixed | 0 | Open |
| S6 | The Pi comes back after a power cut: HQ restarts, the containers are recreated, the state is the same (gates G0, G1) | D30, D37 | Pull the plug mid-run, twice (there is no battery backup); then a clean reboot | Same state, no lost acknowledged work; if Docker's own files break, the recovery is written into the runbook | Recover by hand and record what broke | 0 | Open |
| S7 | Standing roles or a fresh agent per Step (D41) | D2, D37 | Both models on one small scenario. Edges: a question escalated twice; a reboot mid-question; two questions at once; a usage limit while a Team lead waits; a role's log past a context window | One model handles every edge with less machinery | Keep the standing roles (the default) | Before 3 | Open |
| S8 | Herdr's own resume after a reboot | D37's restore | Reboot with agents live | Sessions come back, or `jzf status --mine` restores them | Rely on the restore prompt only | 3 | Open |
| S9 | Neon through Vercel's Marketplace | The golden path (chapter 10) | Link a Neon database to a Vercel project from the Marketplace | Migrations run in the build | A Neon account directly | 1 | Open |
| S10 | A GitHub App's client ID and secret serve Better Auth's "Sign in with GitHub" | Finish Line (chapter 10) | The walking skeleton signs in | Sign-in works with the App's credentials | A separate OAuth app | 8 | Open |
| S11 | Typst compiles inside a Vercel Function | CVgen Studio (chapter 10) | The walking skeleton renders one CV | It fits the function's size and time limits | Render on a separate small service | 9 | Open |
| S12 | OpenRouter's free-model limits are enough for the apps' tests | The products' AI features | A day of the test suite | No limit hit | A paid test key with a hard cap | 8 | Open |
| S13 | A fresh container starts Claude Code with no dialog, in the chosen permission mode, and the managed Stop hook and settings cannot be changed by an agent (review R4-10) | D49, the engine gate (chapter 6) | A new container from the image; an agent tries to edit the hook and the mode | No dialog at start; the agent's edits fail | Seed the first-run state at each start from HQ; stop for a human at first run | 0 | Open |
| S14 | The mailbox survives hostile input (review R4-01) | D31, D47 | A link, a pipe, a huge sparse file, a path-traversal request ID, a flood of requests in `out/` | HQ rejects each, records it, and keeps serving the other containers | Fix HQ's reader before slice 2 relies on it | 2 | Open |
| S15 | Memory: a standing Team lead over 8 hours, plus one Contract First Task's tools in a capped container (review R4-08) | The caps (chapter 4) | Measure memory over time; push the container past its cap | The caps in chapter 4 hold with a reserve; the kernel kills the tool, not the agent | Raise the work container's cap and lower the number of Engineers | 0 and 3 | Open |
| S16 | A real usage limit: HQ reads the reset time, the wake prompt resumes the agent without picking a menu option, and extra usage is off (review R4-12) | D17 | Seen once in slice 0; built and tested in slice 3 | The agent resumes with its turn intact; no option selected; no extra billing | Wake by restarting the agent with its resume pack | 0 and 3 | Open |
| S17 | Raspberry Pi OS enforces containers' memory limits (review R4-07) | The caps (chapter 4) | `docker info` shows memory-limit support; a test container over its limit is killed for memory | Both true | Turn the memory controller on at boot (a runbook step) and test again | 0 | Open |
| S18 | PGlite runs the template's Drizzle tests in the container and on CI (review R4-13) | Tests with no database secret (chapter 10) | The template's database tests on PGlite, on ARM64 and on CI | They pass with the production migrations | A throwaway Postgres container on the work container's own network, no secret | 1 | Open |
| S19 | Revoking a stolen Claude Code login (review R4-02) | The card-loss runbook (chapter 20) | Revoke one slot's login from the owner's account | The copied credential stops working; how long it takes is recorded | Record the gap and change the password as the runbook's step | 0 | Open |

Products have their own spikes too: the **walking skeleton** (chapter 10) proves each app's riskiest parts first. This chapter links to it; it does not copy it.

## Why this and not something else

- **Facts to verify in chapter 7** (until 10 December 2026): one long table cell, with no "holds up" or "if it fails".
- **A Spike Step in the factory's product flow** (D45's option B): products already get the walking skeleton; a general Spike Step is on the Later list.

## Example

Slice 0, spike S1. Two containers run for two days; on the second restart one asks for a login again. The row's fallback is the owner's open decision in chapter 7, now taken with evidence. The result goes into this row, chapter 4 is updated with the chosen option, and slice 3 is planned with it from the start.

## For visuals

- A wall of sticky notes, each a question with a red or green dot; behind each note, a thread to the decisions it holds up, and a dashed arrow to its fallback.
