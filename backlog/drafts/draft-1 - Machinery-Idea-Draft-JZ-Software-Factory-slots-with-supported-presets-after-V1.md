---
id: DRAFT-1
title: >-
  Machinery Idea Draft: JZ Software Factory slots with supported presets (after
  V1)
status: Draft
assignee: []
created_date: '2026-12-04T17:04:15Z'
labels:
  - machinery
  - idea
  - after-v1
dependencies: []
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
**Absorbed, 9 December 2026:** this idea is now part of the JZ Factory design book, `docs/drafts/jz-factory-book/` (see its chapter 7). Read the book, not this draft, for the current design.

Machinery Idea Draft from the owner, 4 December 2026. Not for version 1: pick it up only after version 1 of the JZ Software Factory is finished and tested.

Idea: turn the factory's pluggable parts into slots, each offering a few supported presets.
- Issues: GitHub Issues, Linear, Jira.
- Backlog: Backlog.md, GitHub Projects, Linear.
- Error logs: open; one option is that a project using the factory must follow set conventions.
- Notes, and the other Feedback inputs.
- Workflow and spec-driven development style: for example Addy Osmani's, Matt Pocock's, and a third.

Where it leads: the factory becomes a framework. Someone clones it, uses it to initialise a new project, and an initialisation flow that suits people and agents asks which preset to use for each slot ("We support these 3 spec-driven development styles. Which one?"). The answers are recorded in a config file.

Context: docs/drafts/jz-software-factory-architecture-2026-12-04.md (A8, the framework decision, and its split between Factory Core and Project Choices). Note the tension with the owner's earlier preference to configure by instructions rather than a harness with config files; to be resolved when this is picked up.
<!-- SECTION:DESCRIPTION:END -->
