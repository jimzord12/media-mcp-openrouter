---
id: TASK-55.1
title: Planning reopens nothing an Approved Spec decides (TASK-33)
status: Done
assignee: []
created_date: '2026-12-10T21:51:09Z'
updated_date: '2026-12-10T21:56:35Z'
labels: []
dependencies: []
parent_task_id: TASK-55
ordinal: 98000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Order TASK-33. Files: jz-software-factory/phases/planning.md (Request Classification, Intent Interview, Option Shaping), jz-software-factory/roles/product-analyst.md, GLOSSARY.md only if a term is needed. A rule that holds on every Planning Path, not a new Planning Input Kind: what a request carries out says where its decisions come from, not what is asked, and a kind exists only with a path of its own.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Request Classification records on a Work Request that carries out an Approved Spec, or a section of one, which spec and section it carries out. Proof: the place in planning.md
- [x] #2 For such a request the Intent Interview asks the owner only what that spec leaves open, and nothing the spec decides; the Statement of Intent carries the spec's decisions forward, each marked as from the spec. Proof: Behaviour Check of TASK-33, point 1
- [x] #3 Option Shaping shapes options only for the points the spec leaves open; the spec's decisions are carried forward as decided, not offered again as options. Proof: Behaviour Check of TASK-33, point 2
- [x] #4 When the spec leaves no product point open, Product Options and Product Option Choice record that, naming the spec's sections that settle the product points so a reader can check nothing was left open, and offer nothing; Technical Options still runs (decision 79). Proof: the place in planning.md
- [x] #5 The Product Analyst's role file says it where it describes the interview and the product options. Proof: the place in roles/product-analyst.md
<!-- AC:END -->
