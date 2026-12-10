---
chapter: 20
title: The Pi infrastructure and its security
status: draft
decisions: [D27, D28, D31, D32, D33, D34, D35, D39, D40, D47, D48, D49, D50, D51, D52]
updated: 2026-12-10
---

# 20. The Pi infrastructure and its security

> 🏭 **Factory Floor**: how the factory builds and maintains projects.

The full research, with its runbook, commands and sources, is the owner's [Pi infrastructure blueprint](sources/pi-infrastructure-blueprint-2026-12-09.md). This chapter keeps what the factory's design depends on.

## The problem

The factory runs unattended agents that install packages and run code from the internet, on a small box in the owner's home, around the clock. Without a boundary, one bad package or one confused agent could reach the Pi itself, the home network, other projects or the owner's credentials. And a Pi has real limits: 8 GB of memory, a microSD card, heat.

## How it works

**The machine.** A Raspberry Pi 5 with 8 GB, Raspberry Pi OS Lite 64-bit, wired Ethernet, the existing 256 GB microSD card, active cooling. No new hardware until results show the need (an SSD first). Set up by hand from a written runbook; no infrastructure-as-code tools.

**What runs where.**

| Place | Runs | Trust |
|---|---|---|
| The Pi's host | Factory HQ (systemd service, its own user), Docker Engine, Tailscale, Git | Trusted |
| Worker containers | Herdr, Claude Code, the agents, `pnpm`, the product's code | Untrusted: may run anything from the internet |
| The Git keeper | The product mirrors, fetch and push with the GitHub tokens; it takes finished work as bundles, never mounts a workspace (D47) | Trusted |
| The cloud | GitHub (code, CI), Doppler (the factory's secrets), Pushover, Vercel and Neon (the products) | External |

**The worker boundary.** Every worker container: runs as a non-root user; has no Docker socket, no privileged mode, no host network; has all Linux capabilities dropped; has limits on memory, CPU and processes (chapter 4). Its only host folders:

| Folder | Access |
|---|---|
| Its own workspace (clone, Claude Code config, transcripts) | Read and write |
| `/exchange/out` | Read and write (requests to HQ) |
| `/exchange/in` | Read-only (HQ's replies) |
| Its project's mirror | Read-only |
| Its login slot (the credential file only, D49) | Read and write |
| Its project's `pnpm` store | Read and write |

Its network reaches the public internet only: the Pi (HQ's local port included), the home network, the tailnet and other containers are blocked by firewall rules, IPv6 included. Spike S3 tests every folder and every path in this list.

**Checked before every start (review R4-17).** After a Docker or Tailscale restart or an upgrade, firewall rules can go missing or change order without anyone noticing. So HQ checks the factory's egress and input rules, and that memory limits are in force (chapter 4), before every admission, and refuses when they are wrong.

**The `pnpm` store and the card (review R4-16).** pnpm saves space and writes by hard-linking from its store into `node_modules`, but a link cannot cross two mounts, so a store on a separate mount makes every install copy all of `node_modules` to the card. Gate G6 measures the bytes written per install and decides: the store and the workspace under one mount, or the copy accepted knowingly. Docker is a trust boundary, not a virtual machine: everything inside one container trusts everything else inside it.

**Secrets (D35, narrowed by D40).** Two kinds, two homes. The factory's own (HQ's GitHub tokens, its Vercel token, Pushover's keys) sit in Doppler, in a `factory` project that only HQ reads, on the host, with a read-only token; HQ keeps them in memory for 24 hours, so a Doppler outage stops nothing. The Git keeper gets its GitHub tokens as files in memory (`tmpfs`), never on the card. Each product's (its database URL, Better Auth secret, GitHub App keys, OpenRouter key) go straight into the product's Vercel project, from Vercel's dashboard on the phone or with `jzf secret set` on the host, which HQ sends through its own Vercel token, so no Vercel login is kept on the Pi. Agents never see a value: tests use fake providers, and `jzf setup verify` and the Pre-launch Check look for each secret by name, through Vercel's API (`jzf secret check`). No Doppler token and no product or deploy secret ever enters a worker container; GitHub tokens reach only the Git keeper (D32).

**HQ's own credentials (D39).** For GitHub, one fine-grained token (a GitHub token limited to named repositories and permissions) per product repository (contents, pull requests, actions; **not** workflows, D48), and one for the factory's repository (issues), each made by the owner on github.com when the repository is created and kept in Doppler's `factory` project. `jzf init` creates the repository with the owner's own `gh` login, made for that command and logged out after it, so no account-wide GitHub login stays on the card. For Vercel, one token, also in `factory`. A token that expires or is refused makes the affected Steps `waiting: owner (credential)`, with a Pushover saying which token to renew. A factory GitHub App, minting a short-lived token per request, is on the Later list.

**Code agents write still runs with the products' secrets (review R4-04).** Agents never see a value, but the code they write runs in Vercel's builds and functions, which hold those values. So:

- The template refuses dependency install scripts except a short allowed list, and waits a few days before using a newly published version, where the pnpm version allows it (to verify in slice 1).
- The Reviewer and the Examination see every new or changed dependency, listed by Full Verification (chapter 15).
- Preview deployments get their own keys, separate from Production's; product variables are marked Sensitive in Vercel.
- Each OpenRouter key has a credit limit of its own.
- During version 1, the owner installs Finish Line's GitHub App only on repositories that hold nothing sensitive.

**One engine in version 1 (D34).** The worker image holds Claude Code only; Codex joins after version 1, through the engines file, with its own login gate.

**Subscription logins.** Claude Code runs on the owner's own subscription, signed in through its official login, with no API key and no billing fallback. Each container gets one of two login slots, one per kind of container, that the owner logs in once at setup (chapter 4, D51); containers never share one writable login, and a slot holds the credential only (D49). Whether this holds up unattended (token refresh, several containers at once) is gate G4, tested first in slice 0. A plan's "extra usage", which bills beyond the plan's limits, is a billing fallback too: the owner turns it off at Pi setup, a runbook step (review R4-12).

**Heavy work off the Pi.** The Pi runs Git, installs, lint, typecheck and small tests. Production builds, browser end-to-end tests and anything heavy run on GitHub Actions, asked for by HQ for an exact commit, with a hard spending limit.

**Owner access.** Tailscale between the owner's devices and the Pi; nothing exposed to the internet, no router changes. SSH by key only, no root login. SSH carries the first sitting (`jzf init`, attaching to the control container's Herdr for the interview), the owner's controls (`jzf pause`, `jzf resume`, `jzf abandon`, `jzf away`, `jzf upgrade`) and repairs; everything else happens in the Web App and through Pushover.

**A dead-man check (review R5-04).** Every notice comes from HQ, so a Pi that does not come back after a power cut, or an HQ that keeps crashing, sends nothing. HQ pings an external heartbeat service (for example a free healthchecks-style service) every 5 minutes; after 30 minutes of silence the service alerts the owner by itself. Its ping address works like a secret, so it is kept in Doppler's `factory` project, not in the repository.

**Updates.** Security patches install themselves, with no automatic reboot. Docker, Tailscale, the worker image, Claude Code and Herdr are pinned and upgraded on purpose; a Release Batch keeps the image it started with. Upgrading the factory while a batch runs follows D52 (chapter 14): pins recorded per batch, `jzf upgrade` drains, restarts and reconciles.

**HQ's own packages (review R4-24).** HQ runs with root-equivalent rights through Docker, so its own npm dependencies are few and pinned, and it is installed from its lockfile with install scripts off, or as a package built on CI.

**A lost, stolen or dead card (review R4-06).** The card holds, unencrypted: Doppler's token for HQ (which unlocks every factory secret), the login slots, the Tailscale node key, the private mirrors and HQ's database. The runbook has a page for it: each credential, where to revoke it, in order (Doppler's token first, then the GitHub tokens it unlocks, the Vercel token, Pushover's keys, each Claude Code login, the Tailscale node). A dead card is physically destroyed, never returned or thrown away.

**The gates.** Each must pass before the slice that depends on it runs agents unattended.

| Gate | Proves | Slice |
|---|---|---|
| G0 hardware, G1 OS and boot | The Pi is healthy, comes back after a reboot and after a power cut, and enforces containers' memory limits | 0 |
| G2 image | Every tool runs natively on ARM64 | 0 |
| G3 isolation | A container reaches the internet and nothing else | 0 |
| G4 subscription login | Claude Code stays signed in inside containers, unattended, and starts with no dialog | 0 |
| G5 Herdr | Herdr works inside containers through `docker exec` | 0 |
| G7 phone | The owner acts from the phone over Tailscale, on mobile data | 0 |
| G6 clones and cache | Independent clones and a warm `pnpm` cache work; bytes written to the card per install are measured | 3 |
| G8 CI | HQ asks for CI runs and reads their results | 5 |
| G9 durability | Crashes, reboots and outages lose nothing acknowledged; the Manager and a Team lead resume from records alone after a reboot | 2 and 3 |
| G10 load, G11 operations | More agents at once; secret rotation, rollback, bounded logs | after 5 |

## Why this and not something else

- **Agents straight on the host:** simplest, but unattended code with full access to the Pi.
- **Virtual machines or Docker Sandboxes:** a stronger boundary, but heavy on a Pi and complex; standard containers are enough for one trusted owner, as long as no secret worth stealing is inside them.
- **A self-hosted platform (Coolify, Kubernetes), a self-hosted vault, a self-hosted CI runner:** more to run and secure on a small box; the products are hosted elsewhere anyway.
- **API keys as a fallback when the subscription runs out:** the owner ruled out per-token billing; the factory pauses instead.

## Example

An Engineer installs a package whose install script tries to reach the Pi's SSH port, to read the Claude Code config and to plant a hook in it. The template's settings refuse the install script outright. Had it run: the connection to the Pi is refused by the firewall; the config folder is the container's own, deleted with it, so a planted hook never reaches the control container (D49); and there is no GitHub or Doppler token to find. It could still copy that container's Claude login and reach the internet, which is why the login is the one thing worth stealing, and why the runbook says how to revoke it.

## For visuals

- The Pi as a house with one trusted room (HQ) and several glass boxes (containers); each box has a door to the street (internet) and none to the house; a gatekeeper (the Git keeper) carries code in and finished work out through the trusted room.
