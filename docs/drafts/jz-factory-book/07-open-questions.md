---
chapter: 7
title: Open questions
status: open
decisions: [D21, D40, D41, D48, D53, D56, D57, D58, D60, D61]
updated: 2026-12-10
---

# 7. Open questions

> 🏭🏗️ **Both worlds**: open questions of the Factory Floor and the Shipyard.

Each moves into a chapter once decided. None needs the owner's choice now; they are worked out when their slice comes. Everything else that waits is on the Later list in [chapter 9](09-version-1-scope.md).

## Owner decisions

None open. The last four became D53 to D56, and the Golden Example D57 ([decisions](decisions.md)).

## Next: the consolidation and learning session

The owner's call (10 December 2026): before testing, one session takes a deep breath and rewrites this book so it **teaches** the factory, and so the owner learns it. It produces an entity catalogue, an interface catalogue and the key flows as sequence diagrams; restructures the book in teaching order, with the roadmap as its own Part that links into it; writes each chapter like a book that teaches (an intro, hint boxes, diagrams, a summary, a quiz, and coding exercises where they fit), as an interactive web book from Markdown, starting with one pilot chapter; and ends when the owner can explain the system in five minutes. It adds no new design: gaps it finds go to the testing session or the slices. Its prompt: [`../consolidation-session-prompt.md`](../consolidation-session-prompt.md).

## Then: the testing design session

The owner's call (10 December 2026): testing gets a design session of its own, after the consolidation session. Testing is the strongest tool for the Vision's autonomy: every check a machine makes is time the owner does not spend. The session works as the owner's co-founder and does not reopen D1 to D64; a change testing needs goes to the owner as a decision.

**To settle:**

- What each kind of test proves: unit, contract, integration, end-to-end, the Proof Walk, the smoke check.
- Where each one runs: the container, CI or production.
- What replaces the owner's eyes at the demo (for example a real sign-in by a test account in production), and so whether D56's 24-hour wait after the walking skeleton can shrink or go.
- How the Golden Example is scored (D57, D61): its feature checklist and walkthroughs, and how one run is compared with the real app.
- Whether an agent holding the real app can play the owner in its interview, so Discovery is tested without the owner's sittings.
- Whether any test calls a real LLM, and with which key ([spike S12](21-spikes.md)). The owner prefers a real, cheap call to heavy mocking ([owner preferences](../../OWNER-PREFERENCES.md#testing-with-real-money)).
- Whether its scope includes the factory's own code (HQ, `jzf`, `hq`, the Git keeper): the book has no test strategy for it yet.

**Already decided** (do not reopen without the owner):

- Contract First on every Task, with a blind Tester and a Referee (D40, [chapter 15](15-delivery-flow.md)).
- The Edge-case Tester's mutation checks and the Proof Walk ([chapter 13](13-roles.md)).
- The container runs unit tests, lint, typecheck and Refereeing, and their green is a claim; CI runs only Full Verification and the Release (D40).
- The Examination reads CI's result instead of rerunning the proofs.
- Full Verification lists changed test configs, scripts, skipped tests and dependencies; agents cannot change the workflows (D48).
- Vitest, Playwright and PGlite, with no database URL in any container ([chapter 10](10-golden-path.md), spike S18).
- A test-only sign-in, compiled into non-production builds only; the production smoke checks the public pages, health and the sign-in redirect ([chapter 10](10-golden-path.md)).
- Browser end-to-end tests run on CI only ([chapter 20](20-pi-infrastructure.md)); Vitest uses at most 2 workers, and one heavy command runs at a time per container ([chapter 4](04-running-agents.md)).
- Loop limits: 3 red Refereeing Rounds, the Rigor Round limit for every review and examination loop (D58).
- Every check records its findings, zero included (D21).

**Inputs:**

- The template, forked from blur-stack, ships no tests (D60): the test setup is added in slice 1.
- The Golden Example, ibuiltthis (D61). It is public, with a YouTube build, so "hidden from the factory" means only a private fork and a vague idea that names neither the app nor its source. Scoring must assume the factory's research finds look-alike apps.
- The first factory's testing evidence, in the Media MCP repository: its Proof Walks, `shared/scripts/mutate.mjs` (mutation checks), and the owner's preference on [testing with real money](../../OWNER-PREFERENCES.md#testing-with-real-money).

**Where its outputs land:**

- The template's tests: slice 1 ([chapter 18](18-roadmap.md)).
- The Golden Example's feature checklist and walkthroughs: the GE row of [chapter 18](18-roadmap.md#the-golden-example-d57).
- Scoring a run: slices 5 to 7.
- The simulated owner: slice 6.

## Other open questions, by when they are due

| When | Question |
|---|---|
| Bootstrap step 1 | The factory's repository: its name, and creating it (the only item needed before the bootstrap, [chapter 19](19-bootstrap.md)) |
| Bootstrap step 3 | The Pirates protocol in detail (First Mate, succession, Captains, Programs), learned from the owner's workspace and a First Mate, and how it is set up in the factory's repository |
| Slice 2 | The `jzf` and `hq` command names and arguments, and the event format, in detail; the channels themselves are fixed in [chapter 6](06-reporting-and-enforcement.md) |
| Before slice 3b | Standing roles or a fresh agent per Step (D41): spike S7 in [chapter 21](21-spikes.md) |
| Slice 5 | Cheaper models for some roles: Sonnet for the Implementer, Tester and Referee would stretch the weekly allowance, the roadmap's binding constraint ([chapter 18](18-roadmap.md)). Decide with slice 5's measured usage per Milestone |
| Slice 5 | The numbers in the Task rules and the map's size limits (in the Examination briefs) |
| Slice 6 | The Spec Readiness checklist: its items |
| When their slice comes | Facts to verify, the unknowns only the real machine can answer: the spike register in [chapter 21](21-spikes.md). Still to place there: Codex hooks (after version 1) |
| After Media MCP | The Story ([chapter 17](17-web-app.md)): how it is drawn, chunked and delivered, and the format of a story entry. The owner's lead: short motion-graphics videos from a small, consistent kit Claude can drive, researched first on the web. A separate design session |
| The owner's call | Closing or archiving the six Machinery Idea Drafts this book absorbs (DRAFT-1, 2, 3, 4, 5 and 13 in the Media MCP repository's backlog; each is already marked absorbed) |
