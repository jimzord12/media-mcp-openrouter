---
id: DRAFT-6
title: A fresh Review after a Batch Branch merge that needed conflict resolution
status: Draft
assignee: []
created_date: '2026-12-06T15:52:02Z'
updated_date: '2026-12-06T15:54:10Z'
labels:
  - machinery
  - idea
dependencies: []
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Met as a gap in the agent docs review of TASK-22, not as a problem. The Company protocol said a rebase that needed conflict resolution runs the review loop again. The factory allows no rebase once a Task is committed, so that rule was not brought over. But when another Release Batch is released, the Batch Branch is taken into a Milestone's branch by a merge. If that merge needs conflict resolution after Review approved, the changed code gets no fresh Review. Idea: Delivery says that such a merge sends the Milestone back through Review.
<!-- SECTION:DESCRIPTION:END -->
