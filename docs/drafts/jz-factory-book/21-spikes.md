---
chapter: 21
title: Spikes
status: draft
decisions: [D28, D41, D45]
updated: 2026-12-10
---

# 21. Spikes

> 🏗️ **Shipyard**: how the factory itself is built and maintained.

## The problem

A design review can reason about logic, consistency and security, but some questions only the real machine can answer: does Claude Code stay logged in inside a container, does Herdr work through `docker exec`, does a push work from a read-only mount. The design rests on such assumptions. Scattered across chapters, nobody could see at a glance what is still assumed, what each assumption holds up, and what happens if it is wrong.

## How it works

A **spike** is a small, bounded experiment that answers one unknown. This chapter is the register of every open spike (D45). Each row says what the assumption holds up and, most important, what we do if it fails. A spike is run in the slice named, before the work that depends on it; its result is recorded here and the row is closed.

| # | Spike | Holds up | Test | Pass when | If it fails | Slice | Status |
|---|---|---|---|---|---|---|---|
| S1 | Claude Code stays logged in inside a container, unattended (gate G4) | D27, the login slots (D37, D44) | Two containers, each with its own slot, 48 hours, two restarts | No login asked again | One slot and one container at a time; agents run in turn | 0 | Open |
| S2 | Herdr works inside a container through `docker exec` (gate G5): start, prompt, wait, read, events | D27, D37 | Start an agent, prompt it, wait, read its state and events from the host | Every call answers, with the right pane | Run Claude Code directly in the container, without Herdr, through its own CLI | 0 | Open |
| S3 | A container reaches the internet and nothing else (gate G3) | The whole worker boundary (chapter 20) | The blueprint's test matrix: the Pi, the home network, the tailnet, another container, IPv6 | Every forbidden path fails, the internet works | No unattended agent runs until it passes | 0 | Open |
| S4 | The pusher fetches an exact commit from a read-only mount into a fresh repository and pushes it, untouched by the workspace's own Git config | D32 | An agent commits; a planted `.git/config` tries to redirect the push | The push lands on the assigned branch only | The pusher copies the commit's files instead of fetching, and commits them itself | 0 | Open |
| S5 | The phone reaches HQ over Tailscale Serve, with the identity header, on mobile data (gate G7) | D33 | Open the HQ stub from the phone, off home Wi-Fi; try a spoofed header from another device | It works for the owner only | The Web App waits; the owner uses SSH until fixed | 0 | Open |
| S6 | The Pi comes back after a reboot: HQ restarts, the containers are recreated, the state is the same (gates G0, G1) | D30, D37 | Reboot mid-run | Same state, no lost acknowledged work | Recover by hand and record what broke | 0 | Open |
| S7 | Standing roles or a fresh agent per Step (D41) | D2, D37 | Both models on one small scenario. Edges: a question escalated twice; a reboot mid-question; two questions at once; a usage limit while a Team lead waits; a role's log past a context window | One model handles every edge with less machinery | Keep the standing roles (the default) | Before 3 | Open |
| S8 | Herdr's own resume after a reboot | D37's restore | Reboot with agents live | Sessions come back, or `jzf status --mine` restores them | Rely on the restore prompt only | 3 | Open |
| S9 | Neon through Vercel's Marketplace | The golden path (chapter 10) | Link a Neon database to a Vercel project from the Marketplace | Migrations run in the build | A Neon account directly | 1 | Open |
| S10 | A GitHub App's client ID and secret serve Better Auth's "Sign in with GitHub" | Finish Line (chapter 10) | The walking skeleton signs in | Sign-in works with the App's credentials | A separate OAuth app | 8 | Open |
| S11 | Typst compiles inside a Vercel Function | CVgen Studio (chapter 10) | The walking skeleton renders one CV | It fits the function's size and time limits | Render on a separate small service | 9 | Open |
| S12 | OpenRouter's free-model limits are enough for the apps' tests | The products' AI features | A day of the test suite | No limit hit | A paid test key with a hard cap | 8 | Open |

Products have their own spikes too: the **walking skeleton** (chapter 10) proves each app's riskiest parts first. This chapter links to it; it does not copy it.

## Why this and not something else

- **Facts to verify in chapter 7** (until 10 December 2026): one long table cell, with no "holds up" or "if it fails".
- **A Spike Step in the factory's product flow** (D45's option B): products already get the walking skeleton; a general Spike Step is on the Later list.

## Example

Slice 0, spike S1. Two containers run for two days; on the second restart one asks for a login again. The row's fallback applies: one slot, one container at a time. The result goes into this row, the caps in chapter 4 drop to one live container, and slice 3 is planned with that cap from the start.

## For visuals

- A wall of sticky notes, each a question with a red or green dot; behind each note, a thread to the decisions it holds up, and a dashed arrow to its fallback.
