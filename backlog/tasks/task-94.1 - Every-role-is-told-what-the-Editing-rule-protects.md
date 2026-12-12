---
id: TASK-94.1
title: Every role is told what the Editing rule protects
status: To Do
assignee: []
created_date: '2026-12-12T10:37:58Z'
updated_date: '2026-12-12T10:38:08Z'
labels: []
dependencies: []
parent_task_id: TASK-94
ordinal: 181000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Orders TASK-72 and TASK-82. One principle: the rule against rewriting text by shell protects the repository's files, and every role in either tool is told it. Decision 28: a change to the rule, no guard. Files: CLAUDE.md (Editing), .claude/agents/team-lead.md with its generated .codex/agents/team-lead.toml (node scripts/sync-agents.mjs), docs/project/codex.md.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 CLAUDE.md Editing says what the rule protects: the repository's files in a checkout or worktree; a throwaway copy outside it, such as a Tester's stand-in or a mutation copy, is not covered. The rule stays in CLAUDE.md Editing. Proof: the lines of CLAUDE.md
- [ ] #2 The Team lead's profile carries the editing line the other seven profiles carry, and its generated Codex copy has it. Proof: the line in .claude/agents/team-lead.md, node scripts/sync-agents.mjs --check, and the line in .codex/agents/team-lead.toml
- [ ] #3 docs/project/codex.md points a Codex session with no profile at the rule in CLAUDE.md Editing. Proof: the line, and node scripts/check-links.mjs
- [ ] #4 No profile and no other Machinery file states the rule's reach differently. Proof: a search of .claude/agents/, docs/ and jz-software-factory/ named in the Implementer's report
<!-- AC:END -->
