# Archive manifest, December 2026

What this archive holds, where it came from, and what was left out on purpose. Written 13 December 2026.

## The rule

- **The archive is frozen.** Never edit a file in it. New knowledge goes in the digests (`docs/digest.md` here, and in `jz-factory` and `jz-way`), not in the archive.
- **Links inside archived files may break.** They point to the files' original locations in `jimzord12/media-mcp-openrouter`. When one breaks, follow the source link below for that folder instead.
- The cold reader's entry point is [the digest](../../docs/digest.md), not this folder.

## What is in it

| Folder | What it holds | Why it was kept |
|---|---|---|
| `01-direction/` | The four design records of 13 December 2026: the direction record (Factory V0, The JZ Way, the order of work), the modularity vision (a core plus packages, after pi), the core design (paused after sections 0 to 3), and the Mastra direction (Mastra as the engine, a slim HQ) | They hold the newest decisions and the reasoning that led to the split into jz-factory and jz-way |
| `02-research/` | Four research reports of 13 December 2026: factory frameworks on subscriptions, general workflow engines, Hermes Agent, and skill collections for a way of working | They are the evidence behind choosing Mastra, the CLI-only agent rule, and the skills for the playbooks |
| `03-book/` | The JZ Factory Book: 21 chapters, `decisions.md` (D1 to D64), `glossary.md` and the README. The design of version 1, never built | The safety design, the golden path and many decisions still stand; it is the clean version of the earlier design records |
| `04-factory-v0/` | Factory V0 (the Spike factory, also "the first factory"): the README, glossary, Phases, roles, templates, writing conventions and Factory Evaluation, all prose for agents | The only factory that ran on real work; its shapes (Handover, Done when, Step) and its lessons carry over |
| `05-friction-inbox/` | 52 Friction Reports from real use of Factory V0 on Media MCP (3 to 11 December 2026), plus the README and the Pit Stop log | First-hand evidence of what breaks when agents run a process unattended |
| `06-agent-exams/` | The Agent Exams design draft of 12 December 2026: README, admission standards, glossary, question schema, research gaps | A separate department that examines sources and agents; planned as an outside package |
| `07-other/` | `OWNER-PREFERENCES.md` (how the owner wants replies, what reaches the owner, testing with real money), `book-playbook-notes.md` (rules for writing a book as a source of truth), `golden-path-repo-study-2026-12-10.md` (behind D60 and D61), `factory-domain-model/01-work-and-flow-language.md` and `02-contexts.md` (a DDD model of the book), and `skills-lock.json` (the pinned skills of Media MCP) | The owner's working preferences, reusable practice, and evidence for the golden path and the skills |

## Sources

All from the public repository `jimzord12/media-mcp-openrouter`.

| Archive folder | Source path | Commit |
|---|---|---|
| `01-direction/factory-direction-2026-12-13.md`, `factory-modularity-vision-2026-12-13.md` | `docs/drafts/` | branch `claude/laughing-brown-xczick` at [`8220e0d`](https://github.com/jimzord12/media-mcp-openrouter/tree/8220e0d0d50983ea8b230de5c248eeb0f42a5e52/docs/drafts) |
| `01-direction/factory-mastra-direction-2026-12-13.md`, `factory-core-design-2026-12-13.md` | `docs/drafts/` | branch `drafts/factory-core-design` at [`1d5db7d`](https://github.com/jimzord12/media-mcp-openrouter/tree/1d5db7dc585fcf8c541629654cab59d5267afe44/docs/drafts) |
| `02-research/` (four `*-research-2026-12-13.md`) | `docs/drafts/` | branch `drafts/factory-core-design` at [`1d5db7d`](https://github.com/jimzord12/media-mcp-openrouter/tree/1d5db7dc585fcf8c541629654cab59d5267afe44/docs/drafts) |
| `03-book/` | `docs/drafts/jz-factory-book/*.md` | `main` at [`e25bfa5`](https://github.com/jimzord12/media-mcp-openrouter/tree/e25bfa57c8558b6642ca4090f7027a4047977e81/docs/drafts/jz-factory-book) |
| `04-factory-v0/` | `jz-software-factory/` | `main` at [`e25bfa5`](https://github.com/jimzord12/media-mcp-openrouter/tree/e25bfa57c8558b6642ca4090f7027a4047977e81/jz-software-factory) |
| `05-friction-inbox/` | `docs/machinery-friction-inbox/` | `main` at [`e25bfa5`](https://github.com/jimzord12/media-mcp-openrouter/tree/e25bfa57c8558b6642ca4090f7027a4047977e81/docs/machinery-friction-inbox) |
| `06-agent-exams/` | `docs/drafts/agent-exams/` | branch `drafts/agent-exams` at [`eedbc37`](https://github.com/jimzord12/media-mcp-openrouter/tree/eedbc37f38732b0eabfd7857c8ba7aa806a183d2/docs/drafts/agent-exams) |
| `07-other/OWNER-PREFERENCES.md` | `docs/OWNER-PREFERENCES.md` | `main` at [`e25bfa5`](https://github.com/jimzord12/media-mcp-openrouter/blob/e25bfa57c8558b6642ca4090f7027a4047977e81/docs/OWNER-PREFERENCES.md) |
| `07-other/golden-path-repo-study-2026-12-10.md` | `docs/drafts/golden-path-repo-study-2026-12-10.md` | `main` at [`e25bfa5`](https://github.com/jimzord12/media-mcp-openrouter/blob/e25bfa57c8558b6642ca4090f7027a4047977e81/docs/drafts/golden-path-repo-study-2026-12-10.md) |
| `07-other/book-playbook-notes.md` | `docs/drafts/book-playbook-notes.md` | `main` at [`e25bfa5`](https://github.com/jimzord12/media-mcp-openrouter/blob/e25bfa57c8558b6642ca4090f7027a4047977e81/docs/drafts/book-playbook-notes.md) |
| `07-other/skills-lock.json` | `skills-lock.json` | `main` at [`e25bfa5`](https://github.com/jimzord12/media-mcp-openrouter/blob/e25bfa57c8558b6642ca4090f7027a4047977e81/skills-lock.json) |
| `07-other/factory-domain-model/` (`01-work-and-flow-language.md`, `02-contexts.md`) | `docs/drafts/factory-domain-model/` | `main` at [`e25bfa5`](https://github.com/jimzord12/media-mcp-openrouter/tree/e25bfa57c8558b6642ca4090f7027a4047977e81/docs/drafts/factory-domain-model) |

## What was left out, and why

| Left out | Why | Link |
|---|---|---|
| The design records the book was distilled from: `machinery-design-2026-12-04.md`, `jz-software-factory-architecture-2026-12-04.md`, `machinery-and-harness-design-2026-12-08.md`, `factory-design-docker-first-2026-12-09.md`, `factory-design-consolidation-2026-12-10.md` | History. The book is the clean version of them | [machinery-design](https://github.com/jimzord12/media-mcp-openrouter/blob/e25bfa57c8558b6642ca4090f7027a4047977e81/docs/drafts/machinery-design-2026-12-04.md), [architecture](https://github.com/jimzord12/media-mcp-openrouter/blob/e25bfa57c8558b6642ca4090f7027a4047977e81/docs/drafts/jz-software-factory-architecture-2026-12-04.md), [machinery-and-harness](https://github.com/jimzord12/media-mcp-openrouter/blob/e25bfa57c8558b6642ca4090f7027a4047977e81/docs/drafts/machinery-and-harness-design-2026-12-08.md), [docker-first](https://github.com/jimzord12/media-mcp-openrouter/blob/e25bfa57c8558b6642ca4090f7027a4047977e81/docs/drafts/factory-design-docker-first-2026-12-09.md), [consolidation](https://github.com/jimzord12/media-mcp-openrouter/blob/e25bfa57c8558b6642ca4090f7027a4047977e81/docs/drafts/factory-design-consolidation-2026-12-10.md) |
| The book's teaching edition, `docs/drafts/jz-factory-book/teaching/` | A rewrite in progress, for learning; large | [teaching/](https://github.com/jimzord12/media-mcp-openrouter/tree/e25bfa57c8558b6642ca4090f7027a4047977e81/docs/drafts/jz-factory-book/teaching) |
| The book's sources, `docs/drafts/jz-factory-book/sources/` | Material for the teaching rewrite; large | [sources/](https://github.com/jimzord12/media-mcp-openrouter/tree/e25bfa57c8558b6642ca4090f7027a4047977e81/docs/drafts/jz-factory-book/sources) |
| The book consolidation in progress | Unfinished | [branch `drafts/jz-factory-book-consolidation`](https://github.com/jimzord12/media-mcp-openrouter/tree/drafts/jz-factory-book-consolidation) |
| Session prompts: `architecture-session-prompt-2026-12-04.md`, `consolidation-session-prompt.md`, `testing-design-session-prompt.md`, `starlight-mini-course-prompt.md`, `story-motion-graphics-research-prompt.md` | Single-use: each started one session | [architecture](https://github.com/jimzord12/media-mcp-openrouter/blob/e25bfa57c8558b6642ca4090f7027a4047977e81/docs/drafts/architecture-session-prompt-2026-12-04.md), [consolidation](https://github.com/jimzord12/media-mcp-openrouter/blob/e25bfa57c8558b6642ca4090f7027a4047977e81/docs/drafts/consolidation-session-prompt.md), [testing-design](https://github.com/jimzord12/media-mcp-openrouter/blob/e25bfa57c8558b6642ca4090f7027a4047977e81/docs/drafts/testing-design-session-prompt.md), [starlight](https://github.com/jimzord12/media-mcp-openrouter/blob/e25bfa57c8558b6642ca4090f7027a4047977e81/docs/drafts/starlight-mini-course-prompt.md), [story-motion-graphics](https://github.com/jimzord12/media-mcp-openrouter/blob/e25bfa57c8558b6642ca4090f7027a4047977e81/docs/drafts/story-motion-graphics-research-prompt.md) |
| The domain model's review rounds, `01-review.md` and `02-review.md` | Their outcomes are already in the two kept rounds | [01-review](https://github.com/jimzord12/media-mcp-openrouter/blob/e25bfa57c8558b6642ca4090f7027a4047977e81/docs/drafts/factory-domain-model/01-review.md), [02-review](https://github.com/jimzord12/media-mcp-openrouter/blob/e25bfa57c8558b6642ca4090f7027a4047977e81/docs/drafts/factory-domain-model/02-review.md) |
| The domain model's diagrams, `01-work-and-flow.d2` and `02-context-map.d2` | Diagram sources for the two rounds; the prose holds the model | [01-work-and-flow.d2](https://github.com/jimzord12/media-mcp-openrouter/blob/e25bfa57c8558b6642ca4090f7027a4047977e81/docs/drafts/factory-domain-model/01-work-and-flow.d2), [02-context-map.d2](https://github.com/jimzord12/media-mcp-openrouter/blob/e25bfa57c8558b6642ca4090f7027a4047977e81/docs/drafts/factory-domain-model/02-context-map.d2) |
| Everything about the Media MCP product itself: its code, specs, backlog and deploy docs | Another product, not this effort | [the repository at `main`](https://github.com/jimzord12/media-mcp-openrouter/tree/e25bfa57c8558b6642ca4090f7027a4047977e81) |
