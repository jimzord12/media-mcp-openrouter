---
id: DRAFT-13
title: >-
  Machinery Idea Draft: a one-interview black-box factory with a completeness
  loop
status: Draft
assignee: []
created_date: '2026-12-07T18:51:01Z'
labels:
  - machinery
  - idea
dependencies: []
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
**Absorbed, 9 December 2026:** this idea is now part of the JZ Factory design book, `docs/drafts/jz-factory-book/` (see its chapter 7). Read the book, not this draft, for the current design.

Machinery Idea Draft, 7 December 2026, from the owner, stated to the Manager of Release Batch v1-shared-service. For a separate session that is fully about this topic. Nothing below is agreed or designed yet: the first two parts are the owner's words, lightly ordered, and the rest is context the Manager added.

THE OWNER'S IDEAL, ONCE THE JZ SOFTWARE FACTORY IS COMPLETE

- The owner sits down for around 30 minutes, 1 hour at most, while the agent grills and interviews the owner to find out what the owner wants and how. The agent does all the rest itself.
- The owner treats the whole project as a black box. For example the owner says "I want to make an MCP server that does ABC", and the agent suggests something like 10, 15 or 20 features.
- The owner jumps in only for sensitive things, for example creating an account on Northflank or adding a credit card.

WHAT THE OWNER THINKS IS THE FACTORY'S MISSING PIECE

Based on the chosen features, some other things just make sense to have. The factory needs a loop in which the agent works out what extra the project requires to feel complete and to do its job reliably, and generally tries to work out the edge cases those features will produce. The owner thinks this is the difficult part of the whole process.

THE WORKING RULE THE OWNER SET THE SAME DAY (part of the discussion, because it is the same question: how little of the owner's time the factory needs)

Recorded in docs/OWNER-PREFERENCES.md, "What reaches the owner". In short: the Manager takes every decision up to major ones without asking, and keeps a decision log (the decision, the Phase, Stage or Step, the options, the choice, the reason). The owner is asked only about what is out of the Manager's control, or has a very big impact on the project and is very hard or expensive to reverse, roughly 5 or more hours of work by a frontier agent. The owner's reason: work produced without the owner present is worth far more than the small gain of the owner taking each decision; the goal is the least of the owner's own time, not the most optimal or token-efficient path.

CONTEXT FROM THE FIRST RELEASE BATCH (the Manager's notes, as material for the discussion)

- The factory itself names the owner in many places: picking a Release Batch, the Intent Interview, Product Option Choice, every Stack Choice, the Assumptions Check, the yes of Spec Approval and of Milestone Map Approval, each Triage Card of a Pit Stop, and each deploy. The decision rights cannot loosen a rule of the factory, so the working rule above cannot take full effect until the factory changes. See the Friction Report 2026-12-07-factory-release-keeps-every-deploy-for-the-owner.md in the Machinery Friction Inbox.
- In Planning of batch v1-shared-service the owner was asked for decisions in the Intent Interview (3 questions), Product Option Choice, the Batch Size Check, one Stack Choice, the Assumptions Check (17 assumptions), two narrowed assumptions, and a second batch split after the Spec Size Re-check. Most were small.
- The same batch showed the missing loop at work, late and by accident: the two Spec Review Rounds found 30 Required findings, most of them "what else must be true for this feature to work reliably" (a job stuck after a restart, uploads never released, a deploy on any push to main, a smoke test that proved the wrong storage). A loop that looks for these before the spec is written is the piece the owner describes.

QUESTIONS FOR THE DISCUSSION

- What does the one interview have to capture so that nothing else needs the owner?
- Where does the completeness loop sit: in Option Shaping, in Spec Writing, or as a Stage of its own? What does it produce, and who checks it?
- Which of the factory's owner gates become the Manager's, and what is left that only the owner can do (accounts, payment, secrets)?
- How does the owner see what was decided without them: the decision log, a report at each Release?
<!-- SECTION:DESCRIPTION:END -->
