---
chapter: 7
title: Open questions
status: open
decisions: []
updated: 2026-12-10
---

# 7. Open questions

> 🏭🏗️ **Both worlds**: open questions of the Factory Floor and the Shipyard.

Each moves into a chapter once decided.

| Question | When |
|---|---|
| The Spec Readiness checklist: its items | Build slice 6 (chapter 18) |
| The `jzf` command list and the event format, in detail | Slice 2 |
| The factory's repository: its name, and creating it (the only item needed before the bootstrap, chapter 19) | Bootstrap step 1 |
| The Pirates protocol in detail (First Mate, succession, Captains, Programs), learned from the owner's workspace and a First Mate, and how it is set up in the factory's repository | Bootstrap step 3 |
| The Story (chapter 17): how it is drawn, chunked and delivered, and the format of a story entry. The owner's lead (10 December 2026): short motion-graphics videos from a small, consistent kit Claude can drive, researched first on the web | A separate design session, after the Media MCP project is complete |
| Standing roles or a fresh agent per Step (D41): spike S7 in chapter 21 | Before slice 3 |
| **Owner decision (review R4-11): what if two login slots cannot stay logged in (spike S1 fails)?** "One slot, one container at a time" does not work: the Manager examines while the Milestone's Team lead is live. The options: (a) Claude Code's headless subscription token (documented for unattended use; read-only, no refresh race; but long-lived, so a stolen copy is worth more; to check against the plan's terms); (b) the Manager's mid-Milestone Steps (Task Examination, Examination, Open Findings Decision) run in the work container, one slot for both; (c) standing roles stopped and resumed from their resume packs, so only one container runs at a time | Before slice 3; earlier if S1 fails in slice 0 |
| **Owner decision (review R4-14): who guards `main` on private product repositories?** On GitHub Free, private repositories cannot protect branches (to verify). The options: (a) GitHub Pro, about $4 a month, and a ruleset on `main`; (b) only HQ's branch assignment guards `main`, with agents unable to change CI (D48); (c) public product repositories, which Free can protect, at the cost of the code being public | Before slice 1 |
| Cheaper models for some roles (review R4 sizing): Sonnet for the Implementer, Tester and Referee would stretch the weekly allowance, the roadmap's binding constraint (chapter 18). Decide with slice 5's measured usage per Milestone | Slice 5 |
| The numbers in the Task rules and the map's size limits (in the Examination briefs) | Slice 5 |
| Closing or archiving the six Machinery Idea Drafts this book absorbs (DRAFT-1, 2, 3, 4, 5 and 13 in the Media MCP repository's backlog; each is already marked absorbed) | The owner's call |
| Facts to verify, the unknowns only the real machine can answer: the spike register in chapter 21 (D45). Still to place there: Codex hooks (after version 1) | When their slice comes |

Everything else that waits is on the Later list in chapter 9.
