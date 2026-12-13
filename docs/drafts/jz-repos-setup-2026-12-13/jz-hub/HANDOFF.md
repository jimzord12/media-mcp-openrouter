# Handoff: chart the charter

Written on 13 December 2026 by the session that designed this setup (a cloud session in the owner's earlier repository, `media-mcp-openrouter`). Delete this file, in a pull request, once the charter map exists and the owner has the next prompts.

## Where things stand

- **The three repositories exist and are set up:**
  - jz-hub: this one, the control hub;
  - jz-factory: the engine;
  - jz-way: the owner's way of working.
- **Each has:**
  - its README and AGENTS files;
  - the planning skills in `.claude/skills/` (see `SKILLS.md`);
  - the GitHub Issues tracker guide in `docs/agents/`;
  - a digest of what we know;
  - `main` protected, if GitHub Pro allowed it.
- **This repository also holds** the frozen archive of everything that came before ([archive/2026-12/](archive/2026-12/), see its `MANIFEST.md`) and an unfinished [charter.md](charter.md) with its starting inputs.
- **Nothing is planned yet.** No Wayfinder map exists in any of the three repositories.

## Your job: chart the charter map, with the owner

The owner works from the Claude app, often on the phone. Keep every message short. One question at a time.

1. **Read first:**
   - [README.md](README.md), [AGENTS.md](AGENTS.md), [charter.md](charter.md);
   - [docs/digest.md](docs/digest.md);
   - the wayfinder skill (`.claude/skills/wayfinder/SKILL.md`).
2. **Chart the map**, in the way the wayfinder skill calls "Chart the map". Its first step, "name the destination", is where you write the charter together with the owner:
   - **What we want:** the destination of the whole effort.
   - **How:** start from the starting inputs already in `charter.md`. They are decided; do not reopen them unless the owner does.
   - **Acceptance criteria:** each one checkable. This is the owner's addition to Wayfinder: the root node must say clearly what, how and when it is done.
   - **Out of scope.**

   Write them into `charter.md` and into the map issue's Destination and Notes.
3. **Map the frontier, breadth-first,** and create the map issue (label `wayfinder:map`) and the tickets you can state sharply now. Candidates to discuss, not to impose:
   - **Chart a map for each project** (jz-factory, jz-way). A `task` ticket each, resolved in that repository's own session.
   - **The spike:** prove the factory's direction end to end (below). It belongs on jz-factory's map. Here it may only be a pointer.
   - **How content from jz-way reaches a product repository's `.jz-factory/`** (copy at a pinned version; the mechanism is open).
   - **Where Codex adds value next to Claude.**
   - **How GitHub reaches the factory's machine:** a tunnel, or polling.
   - **The "workflow contract"** between the two projects: how a workflow is written so both a person and the factory can run it. **The owner parked this, to discuss later. Put it under "Not yet specified", not as a ticket, unless the owner says otherwise.**
4. **Stop after charting.** Charting is one session's work.
5. **End by giving the owner the next prompts** (below) in a short message, with the usual **Next:** line.

## The next prompts, for the owner

The owner pastes each into a new cloud session in the named repository, using that repository's environment:

- **jz-factory: chart its map.**

  > Read AGENTS.md and docs/digest.md, then run /wayfinder to chart this repository's map. Its destination comes from the charter map in jz-hub (I'll paste it if you can't read it). Keep my messages short; one question at a time.
- **jz-way: chart its map.** The same prompt, in jz-way. Its session may also attach jz-factory, read only.
- **jz-factory: the spike**, once jz-factory's map exists. It is a ticket on that map, of type `prototype` or `task`:

  > Read AGENTS.md and docs/digest.md, then work the spike ticket on this repository's Wayfinder map: prove Mastra's workflows plus the unmodified `claude -p` end to end for one feature run, in a small Mastra app (plan → wait for my approval → implement → test and fix, at most 3 rounds → ship with a version bump and a changelog entry), against a throwaway private repository.

**What the spike can prove in a cloud session:**

- The Mastra workflow, its pause for approval and its resume.
- The agent step running `claude -p`.
- The result contract.
- The webhook route.
- The pull request.

**What waits for the Raspberry Pi:** a container per step, the Git keeper, and the reboot test. A cloud session has no Pi, and probably no Docker. The ticket says which part was proven where.

**Where its design comes from:** "The spike" section of `archive/2026-12/01-direction/factory-mastra-direction-2026-12-13.md`.
