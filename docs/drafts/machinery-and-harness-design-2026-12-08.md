# Machinery improvements and the Harness: design record, 8 December 2026

Working record of a design session with the owner. Nothing here is a rule (see [the drafts README](README.md)). Machinery files change only in a Pit Stop's Repair.

## The ask, in the owner's words

"Design and plan the Machinery future improvements + explore ideas and proposals on how to create the Harness, which among other things should serve a Web App that is tailor-made to the factory and shows everything in a modern, ultra-visual way, made to let humans absorb a ton of info naturally via visual UI/UX elements, animations, diagrams, even 3D environments if they help."

## Starting material

- The factory as written: `jz-software-factory/` (five Phases, 13 roles, Pit Stop and Repair in `phases/delivery.md`).
- Earlier design records: `machinery-design-2026-12-04.md`, `jz-software-factory-architecture-2026-12-04.md`.
- Machinery Idea Drafts: DRAFT-1 (slots and presets), DRAFT-2 (lanes and targeted runs), DRAFT-3 (Small Change Path), DRAFT-4 (Step Events, Step Checks, live UI), DRAFT-5 (Local Factory Harness), DRAFT-13 (one-interview black-box factory).
- Evidence: 19 Friction Reports in `docs/machinery-friction-inbox/` (all Open on 8 Dec), and batch v1-shared-service's `manager-decisions.md` (39 decisions) and `agent-costs.md`.

## Friction themes (a reading, not a triage; the first Pit Stop triages)

| Theme | Reports | Example |
|---|---|---|
| The factory assumes the owner's Windows machine; it runs in cloud sessions | 8 | A sub-agent Team lead cannot start agents; Engineer profiles have no shell on Linux; GitHub access narrower than Release needs |
| Owner gates outlive the owner's working rule | 4 | Every deploy, the spec's yes, the Approval Round Limit still go to the owner |
| No coordination channel or shared state between sessions | 2 | The owner carried messages between Product Analyst and Manager |
| Review loops are long and expensive | 2 (+ the batch log) | Spec Review ran 8 Rounds; Form Check ran 9; about 1.7 M sub-agent tokens in Planning alone |
| Tool and plan limits | 3 | Codex Plus window runs out in minutes; `skills-lock.json` rewritten |

## Agenda

Thread 1, Machinery:

1. M1 Cloud-first operating model.
2. M2 The owner's time: gates, an asynchronous decision inbox, DRAFT-13.
3. M3 Cost of review loops.
4. M4 Right-sized runs: DRAFT-3, DRAFT-2.
5. M5 The framework later: DRAFT-1.

Thread 2, the Harness:

1. H1 Instructions and the Harness: how they fit. (Decision D1, open.)
2. H2 Where it runs.
3. H3 The event model: one source of truth (DRAFT-4 and DRAFT-5 merged).
4. H4 Components and boundaries.
5. H5 The Web App: views, visual language, where 3D earns its place. Mockups.
6. H6 Roadmap: the first slice.

## Decisions

| # | Subject | Options | Chosen | Date |
|---|---|---|---|---|
| D1 | How the Harness relates to "instructions, not a harness and config files" | A Observer; B Conductor; C Observer first, graduating by rule | Open | |
