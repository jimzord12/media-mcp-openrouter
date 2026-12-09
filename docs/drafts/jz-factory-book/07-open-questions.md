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
| The numbers in the Task rules and the Map Check's size limits | Slice 5 |
| Drawing the Decisions and Findings-and-costs screens (chapter 17) | Slice 4 |
| The first factory's Machinery Idea Drafts this book absorbs: DRAFT-1 (slots and presets), DRAFT-2 (lanes and targeted runs), DRAFT-3 (Small Change Path), DRAFT-4 (Step Events and a live UI), DRAFT-5 (Local Factory Harness), DRAFT-13 (one-interview black-box factory), in the Media MCP repository's backlog | The owner's call |
| Facts to verify: Neon through Vercel's Marketplace; Codex hooks; OpenRouter's free-model limits; a GitHub App's client ID and secret as Better Auth's GitHub sign-in; Herdr's resume after a reboot; which branch a Claude Code cloud session may push to, and which branch HQ pulls | When their slice comes |

Everything else that waits is on the Later list in chapter 9.
