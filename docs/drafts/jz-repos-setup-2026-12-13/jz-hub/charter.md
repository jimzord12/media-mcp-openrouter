# Charter

**Status: not yet charted.** The first planning session fills this in with the owner, using Wayfinder's "chart the map" (grilling), and creates the charter map issue. Until then, only the starting inputs below are written.

## What we want

*To be written with the owner: the destination of the whole effort, in a few lines.*

## How

*To be written with the owner.* Known so far: two projects, in two repositories, under the one-way rule (see [README.md](README.md)).

## Acceptance criteria

*To be written with the owner: how we will know the effort has reached its destination. Each criterion checkable.*

## Starting inputs (decided by the owner, 13 December 2026)

Each line points to the record that holds the detail, in [archive/2026-12/](archive/2026-12/).

- **Two parts.**
  - The way of working: playbooks, workflows, golden paths, conventions.
  - The factory: runs those workflows unattended, started by events.
- **Two repositories plus this hub,** with the one-way rule: jz-way may read jz-factory's contract; jz-factory never knows jz-way.
- **The factory uses Mastra's workflows as its engine;** it does not write its own. Around it, a slim HQ of the factory's own:
  - the agent step;
  - containers;
  - the Git keeper;
  - event intake;
  - usage windows;
  - the safety rules.
- **Subscriptions only.** Agents are the unmodified `claude -p` and `codex exec` programs, on the owner's own logins, inside containers.
  - Never used: Mastra's own agents, Claude "model provider" packages, or any tool that borrows the subscription's login.
- **The engine drives the flow, with a fresh agent per step.** Containers are stateless: everything an agent needs is in the repository.
- **Workflows live in each product repository,** under `.jz-factory/`, beside the context the agents get: golden path, conventions, how work is organised.
  - Agents may read that folder but never change it: the Git keeper refuses an agent's commit that touches it.
  - The factory reads workflows from the protected `main` only.
- **Each product picks its own workflow set,** so two apps on one machine can run different sets.
- **The SDK's agent-run building block takes four inputs:**
  - a playbook;
  - named context layers;
  - the input files;
  - a result contract, a fixed last line the flow branches on.
- **Triggers are generic** ("a file matching this pattern changed on `main`, with this front-matter value"). The product's config fills in the pattern, so the factory knows no work-tracking convention.
- **Product repositories are private, with GitHub Pro.** Both Claude Code and Codex may run.
- **Every ship bumps the version and writes the changelog.**
- **Planning by Wayfinder on GitHub Issues:** the charter map here, one map per project in its own repository.

## Out of scope

*To be written with the owner.*
