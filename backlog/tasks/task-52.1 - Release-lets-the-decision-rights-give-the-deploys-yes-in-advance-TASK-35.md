---
id: TASK-52.1
title: Release lets the decision rights give the deploy's yes in advance (TASK-35)
status: To Do
assignee: []
created_date: '2026-12-10T19:31:08Z'
updated_date: '2026-12-10T20:12:49Z'
labels: []
dependencies: []
parent_task_id: TASK-52
ordinal: 85000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Order TASK-35, factory part. Files: jz-software-factory/phases/release.md (Release's table, the rule on the Batch Branch, Deploy Approval, Deploy Decision, Rollback), jz-software-factory/roles/manager.md (Its part in Release, What it decides, What it sends up), jz-software-factory/roles/release-engineer.md, .claude/agents/release-engineer.md with its generated .codex/agents/release-engineer.toml, jz-software-factory/GLOSSARY.md (Deploy Approval, Approved Release), jz-software-factory/README.md (its Release row).
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 release.md's Deploy Decision says the deploy's yes is the owner's, unless the project's decision rights give it in advance; then the Manager gives the yes for this version itself, without asking the owner, once it has judged the deploy not dangerous. Each Release still needs its own yes: a grant in advance is not a yes for any version. Proof: Behaviour Check of TASK-35
- [x] #2 Deploy Decision lists the danger tests once: the deploy migrates or rewrites live users' data; changes authentication, access checks or the identity boundary; needs a new paid resource, a secret or an account setting; or its rollback plan cannot restore the last live version and its data. A deploy that meets one, or that the Manager is unsure of, goes to the owner. Proof: the place in release.md
- [x] #3 The Manager writes in the release notes that it gave the yes, on which grant, and against each danger test why it does not apply; Version Tagging and Deploy and Verify go on from that yes as from the owner's. Proof: Behaviour Check of TASK-35
- [x] #4 The Manager's role file (Its part in Release, What it decides, What it sends up), the Release Engineer's role file and profile (with its generated Codex file), the glossary's Deploy Approval and Approved Release rows, the README's Release row, and Release's own table, diagram, rule on the Batch Branch and Rollback name the yes as the owner's or the Manager's on a grant in advance. Proof: those places; node scripts/sync-agents.mjs leaves no diff
<!-- AC:END -->
