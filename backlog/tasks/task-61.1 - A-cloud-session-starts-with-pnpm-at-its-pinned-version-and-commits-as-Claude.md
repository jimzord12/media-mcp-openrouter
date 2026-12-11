---
id: TASK-61.1
title: A cloud session starts with pnpm at its pinned version and commits as Claude
status: Done
assignee: []
created_date: '2026-12-11T09:39:37Z'
updated_date: '2026-12-11T10:05:12Z'
labels: []
dependencies: []
parent_task_id: TASK-61
ordinal: 113000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Orders TASK-56 (pnpm half) and TASK-60. Files: docs/project/claude-code.md ("The cloud environment"), docs/CONVENTIONS.md ("Local setup checks": the commit identity and pnpm checks). The setup script itself is proposed by the Team lead with update_environment.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 "The cloud environment" lists pnpm at the version of shared/package.json's packageManager field, linked into /root/.local/bin, among what a session starts with, and no longer says the pnpm check fails there or that pnpm runs in the npx form in a cloud session
- [ ] #2 "The cloud environment" names the identity a cloud session commits as, Claude <noreply@anthropic.com>, set by the setup script in the checkout's local Git config
- [ ] #3 The conventions' commit identity check accepts that identity in a Claude Code cloud session, and keeps the owner's GitHub noreply address on the owner's machine; no other identity is allowed
<!-- AC:END -->
