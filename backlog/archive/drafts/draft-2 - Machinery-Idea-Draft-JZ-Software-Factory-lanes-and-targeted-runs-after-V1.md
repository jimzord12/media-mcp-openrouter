---
id: DRAFT-2
title: 'Machinery Idea Draft: JZ Software Factory lanes and targeted runs (after V1)'
status: Draft
assignee: []
created_date: '2026-12-05T08:57:25Z'
labels:
  - machinery
  - idea
  - after-v1
dependencies: []
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
**Absorbed, 9 December 2026:** this idea is now part of the JZ Factory design book, `docs/drafts/jz-factory-book/` (see its chapter 7). Read the book, not this draft, for the current design.

The owner's idea, recorded for later. Not acted on now; the factory is written as designed first.

## The idea

For the factory to become a stable tool the owner (and maybe others) uses, work needs places to wait, and the factory needs to run in pieces, not only as one flow.

- **Lanes:** queues or lists where work waits between steps, each easy for the owner to inspect: for example the Work Request Pool, the Machinery Friction Inbox, Machinery Improvement Orders, Idea Drafts, evaluation cases.
- **Targeted runs:** the owner can run one Phase, one Stage or even one Step on demand, without starting the whole flow. Example: spend a few hours fixing improvement proposals, outside any Milestone or Pit Stop.
- **Modular by design:** every Process Element can be started on its own, as long as what it accepts exists.

## What the factory already has that points this way (the manager's notes)

- Every Phase, Stage and Step already states what it Accepts and Produces. A targeted run is "start this element with an input of the kind it accepts"; most of the contract is already written.
- Several lanes already exist as records: the Work Request Pool and the signal lists on the main branch, the Machinery Friction Inbox and the orders on a Batch Branch, Idea Drafts in the backlog. What is missing is one place that lists every lane and how to look at each.

## Questions for when it is designed

- What a targeted run skips. Every element after the first takes on trust what the skipped elements would have checked (for example, a Repair run without Agent Quick Triage and Owner Decision has no Triage Card). Each element needs to say what it assumes about its input, so a targeted run can supply it or check it.
- Which branch and which Manager a targeted run uses when it is outside any Release Batch, under the rule that the main branch holds released work only.
- Whether a targeted run of machinery work still goes through Repair's Form Check and Behaviour Check (the manager's view: yes, those are what make machinery changes safe).
- How it fits the slots idea (DRAFT-1), which also makes the factory more configurable.
<!-- SECTION:DESCRIPTION:END -->
