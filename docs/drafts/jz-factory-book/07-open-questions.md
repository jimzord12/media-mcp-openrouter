---
chapter: 7
title: Open questions
status: open
decisions: [D7, D41, D48, D56]
updated: 2026-12-10
---

# 7. Open questions

> 🏭🏗️ **Both worlds**: open questions of the Factory Floor and the Shipyard.

Each moves into a chapter once decided. One needs the owner's choice; the rest are worked out when their slice comes. Everything else that waits is on the Later list in [chapter 9](09-version-1-scope.md).

## Owner decisions

The IDs (R4-11 and so on) are the design-review findings that raised them.

### R5-10: should slice 5's tuning runs build a real product?

- **Why it matters:** slice 5 tunes the Playbook on 8 to 15 Milestone runs of a throwaway hand-written spec; the first live product comes only at slice 8, months away. That is the owner's own pattern for leaving projects half finished.
- **Options:**
  - (a) Keep the throwaway spec.
  - (b) Make slice 5's spec Finish Line's, so tuning builds real Milestones, deployed by hand until slice 7; slice 8 then reruns Finish Line from `jzf init`, as D7 requires.
  - (c) (b), but slice 8 runs a third small app instead, keeping D7's "from `jzf init`" clean.
- **Cost:** no extra agent usage; about 3 to 6 owner hours to write the spec. It turns on how D7 is read.
- **Deadline:** before slice 5.

## Other open questions, by when they are due

| When | Question |
|---|---|
| Next design session | **Testing strategy**, a design session of its own (the owner's call, 10 December 2026). Testing is the strongest tool for the Vision's autonomy: every check a machine can make is time the owner does not spend. To settle: what each kind of test proves (unit, contract, integration, end-to-end, the Proof Walk, the smoke check), which run where (container, CI, production), what replaces the owner's eyes at the demo (for example a real sign-in by a test account in production), and so whether D56's wait after the walking skeleton can shrink or go |
| Bootstrap step 1 | The factory's repository: its name, and creating it (the only item needed before the bootstrap, [chapter 19](19-bootstrap.md)) |
| Bootstrap step 3 | The Pirates protocol in detail (First Mate, succession, Captains, Programs), learned from the owner's workspace and a First Mate, and how it is set up in the factory's repository |
| Slice 2 | The `jzf` command list and the event format, in detail |
| Before slice 3 | Standing roles or a fresh agent per Step (D41): spike S7 in [chapter 21](21-spikes.md) |
| Slice 5 | Cheaper models for some roles: Sonnet for the Implementer, Tester and Referee would stretch the weekly allowance, the roadmap's binding constraint ([chapter 18](18-roadmap.md)). Decide with slice 5's measured usage per Milestone |
| Slice 5 | The numbers in the Task rules and the map's size limits (in the Examination briefs) |
| Slice 6 | The Spec Readiness checklist: its items |
| When their slice comes | Facts to verify, the unknowns only the real machine can answer: the spike register in [chapter 21](21-spikes.md). Still to place there: Codex hooks (after version 1) |
| After Media MCP | The Story ([chapter 17](17-web-app.md)): how it is drawn, chunked and delivered, and the format of a story entry. The owner's lead: short motion-graphics videos from a small, consistent kit Claude can drive, researched first on the web. A separate design session |
| The owner's call | Closing or archiving the six Machinery Idea Drafts this book absorbs (DRAFT-1, 2, 3, 4, 5 and 13 in the Media MCP repository's backlog; each is already marked absorbed) |
