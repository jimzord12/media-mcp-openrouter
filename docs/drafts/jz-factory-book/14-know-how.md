---
chapter: 14
title: "Know-how: Playbook, skills, golden-path guides"
status: agreed
decisions: [D50, D52, D60, D64]
updated: 2026-12-10
---

# 14. Know-how: Playbook, skills, golden-path guides

> 🏭 **Factory Floor**: how the factory builds and maintains projects.

## The problem

An agent does good work only with the right know-how in its context, and not much else. The first factory relied on each engine finding its instructions and skills by itself (`.claude/skills/`, `.agents/skills/`, agent profiles), which differs between Claude Code and Codex and broke in cloud sessions (profiles with the wrong shell, skills missing). With swappable engines ([chapter 4](04-running-agents.md)), the factory cannot depend on how each engine discovers things.

## How it works

Four layers of know-how, from the most general to the most specific:

| Layer | Holds | Lives | Changes |
|---|---|---|---|
| **Company Protocol** | The roles, what each may do, and the separations between them (the blind Tester, the Manager examining) | `protocols/company/` in the factory's repository (D64) | With each factory version |
| **Playbook** | Each Phase, Stage and Step: who does it, what it accepts, produces, and when it is done; it names the protocol it runs on | `playbooks/default/` in the factory's repository (D64) | With each factory version |
| **Skills** | How to do one kind of work well, in the Agent Skills format (`SKILL.md`): test-driven development, code review, debugging, writing a spec | The factory package, pinned copies | With each factory version |
| **Golden-path guides** | How we build on the golden path: the project template, conventions per provider slot (Next.js as BFF, Hono, Drizzle, Better Auth), and the **Provider Notes** (Vercel, Neon, Better Auth with Google and GitHub, GitHub App, OpenRouter) | The factory package | With each factory version, often from Friction Triage issues |
| **Project context** | This product's Product Brief, spec, Milestone Map, decisions | The product repository, `.factory/` | During the run |

**The context pack.** When an agent runs `hq step start`, HQ returns one context pack for that Step: the role's file, the Step's instructions, at most one skill, the golden-path guides the Step needs, and the Step's inputs from the project. HQ reads those inputs from the trusted mirror, at the commit it names, never from a container's workspace, which an agent could point at a file of HQ's ([chapter 6](06-reporting-and-enforcement.md)). The pack is the brief. It is the same for every engine, so a Step behaves the same on Claude Code and on Codex.

**One Step, at most one skill.** Kept from the first factory's design: the Step's own instructions hold the order and the inputs; a skill only says how to do the work well. Swapping a skill changes one line of one Step.

**The project template.** `jzf init` creates the repository from the golden path's template: one package with the folders `src/app`, `src/server`, `src/db` and `src/shared` (D60), forked from blur-stack, the lint, format, test and CI setup, and a health check end to end. The walking skeleton starts from a running app, not an empty folder.

**Third-party skills.** The first factory used Addy Osmani's agent skills. The package ships pinned copies of the ones its Steps name (with their licences), so a run never fetches anything mid-way and a skill never changes under a running project.

**Upgrading while a batch runs (D52).** One HQ on the host serves every project, and the owner improves the factory mid-run (slice 8's friction fixes depend on it). Without a rule, a fix to a Provider Notes file would silently change the next Step's pack, or never reach it, and no one could tell which. So:

- Each Release Batch records its pins in `.factory/`, committed by the Git keeper when HQ creates the batch's branch: the factory package version, the worker image digest, the Claude Code version. Each Milestone's work records name the pins it ran with.
- HQ keeps the Playbook, skills and guides of every pinned version, so a running batch keeps getting the packs it started with.
- `jzf upgrade` installs a new version: it pauses the run (D50), lets running Steps finish, restarts HQ, reconciles, and resumes. The new Playbook applies from the next Milestone boundary; a Milestone never changes version mid-way. The worker image stays per batch ([chapter 20](20-pi-infrastructure.md)).
- HQ's database and the event format migrate forward only; an older batch's records stay readable.

**Version 1 ships only what its Steps name.** No skill, guide or Provider Notes file that no Step of version 1 uses.

## Why this and not something else

- **Let each engine discover skills itself** (as the first factory did): no assembly code, but different behaviour per engine, and an agent may load many skills or none.
- **Several skills per Step**: more know-how, but the skills start to carry a second workflow beside the Steps (the first factory's architecture record, its point A7: a skill graph beside the Steps would be a second workflow inside the workflow).
- **Fetch skills at run time**: always the newest, but a project's behaviour could change between two Steps.

## Example

Task 2 of Finish Line, Code Writing. The Implementer runs `hq step start`. Its pack holds: the Implementer's role file, the Code Writing Step, the test-driven development skill, the Hono and Drizzle guides, the GitHub App Provider Notes, the Task's contract and the Tester's test names (not their code). Nothing else.

## For visuals

- A context pack as a box being filled from four shelves (Playbook, Skills, Guides, Project) before it is handed to an agent.
