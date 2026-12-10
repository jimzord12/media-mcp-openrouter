# Factory design session: consolidation and learning (10 December 2026)

A Factory design session that rewrites [the JZ Factory book](jz-factory-book/README.md) so it teaches the factory, and makes sure the owner learns it.
Started by the Manager at the owner's request; its brief is [consolidation-session-prompt.md](consolidation-session-prompt.md).
Design and writing only: it adds no new design, and nothing here is in force until written into the factory itself.

Branch: `drafts/jz-factory-book-consolidation`, cut from `main` after #85.

## Read first (done)

- The book: README, chapters 1 to 21, decisions D1 to D64, the glossary.
- The session record [factory-design-docker-first-2026-12-09.md](factory-design-docker-first-2026-12-09.md).
- [The owner preferences](../OWNER-PREFERENCES.md), the newer copy on `batch/v1-shared-service` (the 🔄 Now and ➡️ Next layout).
- `docs/explain/` and its convention in [the conventions](../CONVENTIONS.md#explanation-pages).

## Plan

1. **Pilot chapter:** "The entities", in the full teaching format, plus three sample entity pages of the catalogue, so the owner sees both the teaching chapter and the reference card.
2. The owner reads it slowly and says what works. Nothing else is written until then.
3. Two renderings of the same pilot (mdBook with mdbook-quiz; Astro Starlight with our own quiz components); the owner picks by seeing both.
4. Then the rest, in the pilot's style: the entity and interface catalogues, the key flows, the book in teaching order, the "Building the factory" Part, the appendices, the Later list, one interactive explainer page.
5. Review Rounds with fresh reviewers, one at a time: nothing lost, teaching quality, quizzes correct.
6. Exit: the owner explains the system back in about five minutes.

## Owner decisions

One at a time, in the order needed.

| # | Decision | Status |
|---|---|---|
| C1 | Which chapter is the pilot | Asked |
| C2 | How free-text quiz answers are checked by an AI | Next |
| C3 | mdBook or Starlight, after seeing the pilot in both | After the pilot |

## Gaps and contradictions found (no new design; for the testing session or a slice)

Found while reading. None blocks the rewrite; each is carried as written and flagged here.

| # | Where | What | For |
|---|---|---|---|
| G1 | Ch. 6 request table, ch. 8, ch. 16 | `hq secret check` is listed as used by Setup Verify, but Setup Verify is HQ's own machine Step started by `jzf setup verify`, so no agent sends that request there. Only the Pre-launch Check uses it | Slice 2 (command names) |
| G2 | Ch. 5, 6, 8, 12 | The kind and the committer of some records are not stated: `setup.verified`, Brief Approval ("an owner touch and a work record"). Work records are committed by agents through `hq`; the Git keeper commits only Records, pins and the Release Report. Who commits these two, and on which branch? | Slice 2 (event format) |
| G3 | Ch. 16 Release Candidate | "HQ runs `hq ci run`": `hq` is the agents' CLI; a machine Step is HQ acting itself. Wording only | Interface catalogue wording |
| G4 | Glossary "Workspace, Tab, Pane"; D4 | Inside containers the layout names Tabs and Panes only; whether each container's Herdr has one Workspace is not said | Slice 3a |
