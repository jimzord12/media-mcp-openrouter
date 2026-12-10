---
chapter: 2
title: Constraints
status: agreed
decisions: [D1, D27]
updated: 2026-12-10
---

# 2. Constraints

> 🏭 **Factory Floor**: how the factory builds and maintains projects.

## The problem

Without fixed constraints, every design question reopens every other one. These are decided from the start.

## How it works

| Constraint | What it means |
|---|---|
| JS/TS only, for now | Every predefined option is in the JS/TS ecosystem |
| No Factory Harness of our own (D1) | We do not build a program that wraps the agents. The harness is **Herdr plus Claude Code or Codex** |
| Local or remote, through Herdr in containers | It runs on a Linux machine with Docker (a Raspberry Pi 5 first); agents run in Herdr (a terminal workspace manager that keeps agent sessions alive) inside worker containers (D27); the owner attaches with `docker exec … herdr` over SSH. No desktop apps |
| Easy to set up on a Raspberry Pi 5 | A small always-on box is the reference machine |
| Engines are swappable | Claude Code and Codex are engines, not specialists. Configuration picks which runs where ([chapter 4](04-running-agents.md)). Version 1 runs Claude Code only ([chapter 9](09-version-1-scope.md)) |
| Product repositories on GitHub, private first | Both public and private are to be supported; the first version supports private only |

## Why this and not something else

- **Herdr** already does what we would otherwise build: it keeps agent sessions alive on a server, lets clients attach from anywhere, reports each agent's state (idle, working, blocked, done), and has a CLI and a socket API. It runs on Linux ARM64, so on a Pi 5.
- **A Pi** answers a real problem: the owner works from the cloud and cannot keep a PC on all day. A Pi is cheap to leave running.
- **No desktop apps** keeps the Pi headless and every machine equal.
- **Private repositories first** let the factory's event log hold costs and decisions without exposing them.

## Example

The owner sets up a Pi 5 once, by the runbook of [chapter 20](20-pi-infrastructure.md): on the host Node, Git, the GitHub CLI (`gh`), Docker, Tailscale, the factory package with Factory HQ (the trusted program that runs the factory on the host), and HQ's token for Doppler (the vault for the factory's secrets); then the worker image with Herdr and Claude Code (Codex joins after version 1). From then on, they start a project from their phone over SSH, hold the first sitting (the owner's one long session: interview, brief, setup) there, and watch everything else in the Web App.

## For visuals

- A Pi on a shelf, with lines to a phone, a laptop and GitHub.
