---
chapter: 7
title: Open questions
status: open
decisions: [D7, D41, D48]
updated: 2026-12-10
---

# 7. Open questions

> 🏭🏗️ **Both worlds**: open questions of the Factory Floor and the Shipyard.

Each moves into a chapter once decided. Four need the owner's choice; the rest are worked out when their slice comes. Everything else that waits is on the Later list in [chapter 9](09-version-1-scope.md).

## Owner decisions

The IDs (R4-11 and so on) are the design-review findings that raised them.

### R4-14: who guards `main` on private product repositories?

- **Why it matters:** on GitHub Free, private repositories cannot protect branches (to verify). A bug in HQ could then push straight to `main`, and Vercel would deploy it to production.
- **Options:**
  - (a) GitHub Pro and a ruleset on `main`: GitHub itself refuses the push. About $4 a month.
  - (b) Only HQ's branch assignment guards `main`, with agents unable to change CI (D48). Free; one HQ bug can reach production.
  - (c) Public product repositories, which Free can protect. Free; the products' code is public.
- **Deadline:** before slice 1.

### R4-11: what if two login slots cannot stay logged in?

- **Why it matters:** if spike S1 fails, "one slot, one container at a time" does not work, because the Manager examines work while the Milestone's Team lead is live.
- **Options:**
  - (a) Claude Code's headless subscription token, documented for unattended use: read-only, no refresh race; but long-lived, so a stolen copy is worth more. To check against the plan's terms.
  - (b) The Manager's mid-Milestone Steps (Task Examination, Examination, Open Findings Decision) run in the work container: one slot for both.
  - (c) Standing roles are stopped and resumed from their resume packs, so only one container runs at a time. Slower.
- **Deadline:** before slice 3; earlier if S1 fails in slice 0.

### R5-02: can anything the owner learns after Brief approval reach the run?

- **Why it matters:** today a changed Product Question answer and a demo comment are only notes, and the next batch starts right after Friction Triage. But the demo is the only check of the real production sign-in ([chapter 10](10-golden-path.md)), so a defect found there is expected and has no way back.
- **Options:**
  - (a) Keep it as is: notes only. Free.
  - (b) An **owner fix request**: "Something's wrong" in Needs you and on the "it's live" notice. The standing Manager waits for it (`jzf wait --for owner-request`) and turns it into a fix Milestone in the current or next batch, like a roll forward; it raises a Blocker only if the request changes the product. About 1 to 2 days in slice 7; no Interviewer, no spec amendment.
  - (c) (b), plus, after the walking skeleton only, the next batch waits up to 24 hours for "Looks good" or "Something's wrong".
- **Note:** (b) and (c) partly reverse a cut the owner accepted (the Feedback Phase moved to Later).
- **Deadline:** before slice 7.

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
