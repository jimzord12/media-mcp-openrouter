---
id: TASK-52.2
title: The decision rights give the deploy's yes in advance (TASK-35)
status: To Do
assignee: []
created_date: '2026-12-10T19:31:13Z'
updated_date: '2026-12-10T20:14:08Z'
labels: []
dependencies: []
parent_task_id: TASK-52
ordinal: 86000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Order TASK-35, project part: records the owner's answer of 7 December 2026. Files: docs/project/decision-rights.md (The owner's list, Pre-approved), and docs/project/claude-code.md (On GitHub) by Manager decision 69. Starts from the branch lists/manager-deploys (commit 6cee92f), read, not merged, with the review findings in its Friction Report.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 decision-rights.md's Pre-approved gives the deploy's yes in advance for every deploy the Manager does not judge dangerous by Deploy Decision's tests, quoting the owner's words of 7 December 2026, and points to Deploy Decision for the tests and the record instead of restating them. Proof: Behaviour Check of TASK-35
- [x] #2 The owner's list no longer gives every release or deployment, or each deploy in Deploy Approval, as always the owner's: it keeps a deploy the Manager judges dangerous or is unsure of, and anything a deploy needs that spends money or touches real users' data. Proof: the place in decision-rights.md
- [x] #3 The pull-request flow's line on the merge of a Batch Branch into main says it follows Deploy Approval's yes, the owner's or the one given in advance. Proof: the place in decision-rights.md
- [x] #4 docs/project/claude-code.md says a grant in advance moves the decision, not the hands: a step of Release the Manager's tool cannot take stays the owner's touch, asked as a touch and not as a decision; in a cloud session those are pushing the version tag, and merging the Batch Branch into main under the session's safety check. Proof: the place in claude-code.md (Manager decision 69)
<!-- AC:END -->
