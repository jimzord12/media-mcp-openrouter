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
| The factory's repository: its name, and creating it (the only item needed before the bootstrap, chapter 19) | Bootstrap step 1 |
| The Pirates protocol in detail (First Mate, succession, Captains, Programs), learned from the owner's workspace and a First Mate, and how it is set up in the factory's repository | Bootstrap step 3 |
| The Story (chapter 17): how it is drawn, chunked and delivered, and the format of a story entry | A separate design session, after the Media MCP project is complete |
| HQ's own credentials: a factory GitHub App (a token per request, one repository and one permission at a time) or fine-grained tokens per product; a Vercel token; a Doppler token able to create product projects (Round 2 of the review, R2-07) | Owner decision, before slice 2 |
| How the factory package reaches a Claude Code cloud session for detached Discovery (public npm, GitHub Packages, a tarball), and that detached `jzf` builds the context pack and applies the guards itself | Slice 6 |
| The numbers in the Task rules and the Map Check's size limits | Slice 5 |
| Drawing the Decisions and Findings-and-costs screens (chapter 17) | Slice 4 |
| Closing or archiving the six Machinery Idea Drafts this book absorbs (DRAFT-1, 2, 3, 4, 5 and 13 in the Media MCP repository's backlog; each is already marked absorbed) | The owner's call |
| Facts to verify: Playwright's size on ARM64 (only if any browser test must run on the Pi; chapter 20 sends them to GitHub Actions); how Claude Code's login persists in a container's volume (gate G4); a pusher that cannot be misled by the workspace's own Git config (chapter 6); Doppler's Vercel sync on its free plan (D35; if not, product secrets are written to Vercel directly); Neon through Vercel's Marketplace; Codex hooks; OpenRouter's free-model limits; a GitHub App's client ID and secret as Better Auth's GitHub sign-in; Herdr's resume after a reboot; a `git push` from a read-only workspace mount (the pusher, D32); Herdr's events read through `docker exec`; which branch a Claude Code cloud session may push to, and which branch HQ pulls | When their slice comes |

Everything else that waits is on the Later list in chapter 9.
