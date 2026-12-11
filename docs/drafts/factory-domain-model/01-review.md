# Round 1 review, by the consolidation session (11 December 2026)

The consolidation session's review of [01-work-and-flow-language.md](01-work-and-flow-language.md).
It checked the key findings against the book (glossary, ch. 1, 11, 12, 16, decisions.md) and found them accurate.
Below: how each finding is settled, and where it goes.

## Verdict

- The model is right: two trees (work and flow), crossing in the Step instance; each Phase run works on one level of the work tree.
- It becomes the core of the new chapter 1, "The concepts".
- Several findings the report filed as contradictions or gaps are wording: the book's more detailed text already decides them. Those are fixed in the book, not sent anywhere.

## How each finding is settled

| Finding | Settled as | Why | Where it goes |
|---|---|---|---|
| A1 to A11 | Wording | As the report says | Chapter 1 and the glossary, in the rewrite |
| A4 "run" | Wording | Define "the run" as everything one Project does, from Init to finished; a "Phase run" is one run of one Phase on one work item (A5) | Chapter 1 |
| A7 Interview Round | Wording, kept for now | Renaming a factory term is a design change; the book explains that an Interview Round is one topic, not a retry. Raised with the owner only if it confuses them | Chapter 1, a "watch out" box |
| B1 Task "alone" | Wording | The intent is a size: small enough to build and prove on its own. Contract First is decided (D40), so the staffing reading cannot be the intent | Glossary and chapter 1 |
| B2 "(kept)" | Wording | The glossary marks a changed meaning as "kept, meaning changed" | Glossary |
| B3 Milestone Map | Wording | Chapter 16's Slicing Step, Map Review and fix entries all speak of one map; chapter 11's "each with its Milestone Map" reads as "each with its part of the map" | Chapter 11 rewrite |
| B4 Task branches in D38 | Wording | D38's row gets "narrowed by D40" like the others | Decisions appendix |
| B5, B7 | Gap, joined to G2 | Who records `step.finished` for machine and owner Steps, and where, is not decided | Gaps list, G2 widened; slice 2 (event format) |
| B6 Step instance identity | Wording, flagged | The state diagram (the detailed text) keeps one instance across attempts. So the identity is the Step, the work item and the Round; the attempt is a counter on the instance. The testing session confirms | Chapter 1; gaps list as G5 for confirmation |
| C1 Assignment | Settled: option A | Drop the term; the Step instance carries the brief and the report. No design change; D41 stays open | Chapter 1, one line on what replaced it |
| C2 What a ladder retry reruns | Gap | Not decided | Gaps list G6; testing session, then slice 3 |
| C3 Fix request after the next batch starts | Gap | Not decided; a product-flow choice, but it can wait for the first second batch | Gaps list G7; brought to the owner by the slice that builds Next Batch |
| C4 Stage instance | Settled: option A | Chapter 12's roll-up already says a Stage takes its state from its Steps; nothing above a Step instance is stored | Chapter 1 |
| C5 A Release that runs again | Gap | Not decided | Gaps list G8; testing session, then slice 3 |
| C6 Run map rows above a Milestone | Gap, Web App | Not decided | Gaps list G9; the Run map slice |

## The "entity" clash

- The session agrees with the report: the book says "component" for things that run, and keeps "entity" free for DDD's meaning.
- It renames chapter 2 ("The entities" → "The components") and the "Entity catalogue". So it goes to the owner as a decision, with this as the recommendation.

## What the child does next

Nothing until asked. Round 2 (bounded contexts and the context map) starts when the consolidation session asks, after chapter 1 is written.
