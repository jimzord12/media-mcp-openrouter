---
chapter: 7
title: Open questions
status: open
decisions: []
updated: 2026-12-09
---

# 7. Open questions

Each moves into a chapter once decided.

| Question | When |
|---|---|
| The Spec Readiness checklist: its items | Build slice 6 (chapter 18) |
| The `jzf` command list and the event format, in detail | Slice 2 |
| The factory's repository: its name, and creating it (the only item needed before slice 1) | Before slice 1 |
| Docker for the factory's machine: one image with the package and a pinned toolchain (Node, Claude Code, Herdr, `gh`), isolating unattended agents from the Pi. To weigh: logins kept in volumes, Herdr reached through the container, Playwright's size on ARM64, one container or one per project, and an owner's exception to the version 1 rule (chapter 9). HQ stays the non-AI orchestrator either way | Before slice 3 |
| How the factory's repository is built: the traditional way (chapter 11), or Milestones and Tasks run by the current JZ Software Factory (the owner's wish on 9 December 2026, chapter 19) | Before slice 0 |
| The Story (chapter 17): how it is drawn, chunked and delivered, and the format of a story entry | A separate design session, after the Media MCP project is complete |
| The numbers in the Task rules and the Map Check's size limits | Slice 5 |
| Drawing the Decisions and Findings-and-costs screens (chapter 17) | Slice 4 |
| Closing or archiving the six Machinery Idea Drafts this book absorbs (DRAFT-1, 2, 3, 4, 5 and 13 in the Media MCP repository's backlog; each is already marked absorbed) | The owner's call |
| Facts to verify: Doppler's Vercel sync on its free plan (D35; if not, product secrets are written to Vercel directly); Neon through Vercel's Marketplace; Codex hooks; OpenRouter's free-model limits; a GitHub App's client ID and secret as Better Auth's GitHub sign-in; Herdr's resume after a reboot; a `git push` from a read-only workspace mount (the pusher, D32); Herdr's events read through `docker exec`; which branch a Claude Code cloud session may push to, and which branch HQ pulls | When their slice comes |

Everything else that waits is on the Later list in chapter 9.
