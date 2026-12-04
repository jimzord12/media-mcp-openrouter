# JZ Software Factory architecture, design session of 4 December 2026

Working record of the design conversation started from [the session prompt](architecture-session-prompt-2026-12-04.md). It builds on [the machinery design record](machinery-design-2026-12-04.md) and does not reopen what that record settles. Nothing here is a rule yet (see [the drafts README](README.md)).

## Decisions

| # | Subject | Decision | Status |
|---|---|---|---|
| A1 | Session scope | Moments that follow the calendar (a start of the day, when Idea Drafts reach the owner) are left out of this session. The session designs the factory independent of time. | Agreed |
| A2 | Way of working | Top-down: first every phase at the highest level, with its input and output only; then deeper into each phase. Architecture is shown with diagrams. | Agreed |
| A3 | Phases of the factory | Five phases, each one's output the next one's input; see below. The diagram shows only the phases and how they connect. | Agreed |
| A4 | Self-improvement and self-maintenance | Missing from the phases picture (today only the Pit Stop inside Delivery). Left out for now to keep the picture simple; to be integrated later. | Deferred by the owner |
| A5 | One base template for Phase, Stage and Step | Every Phase, Stage and Step is described with the same small base (the Process Element Template, below), which each level may extend but never strip. The owner's idea; flexible enough, not rigid. | Proposed, owner to confirm the fields |
| P1 | Planning Input Kinds | Planning accepts a fixed list of input kinds, named so an agent knows what can arrive (below). Not a schema. | Proposed, owner to confirm the names |
| P0 | Planning, inspiration | Planning is designed with Addy Osmani's Define-phase skills in mind: `interview-me`, `idea-refine`, `spec-driven-development`. | Agreed |

## A3. The phases (first draft, proposed by the manager)

| Phase | Input | Output | State |
|---|---|---|---|
| 1 Planning | A vague idea or request from the owner | An approved spec: one file in the repository | Not designed |
| 2 Decomposition | The approved spec | Milestones and Tasks in Backlog, each Milestone linked to the spec | Not designed |
| 3 Delivery | One Milestone with its Tasks | A merged pull request and a milestone report; the Pit Stop after it | Designed (Delivery Cycle) |
| 4 Release | Merged Milestones on `main` | A live version, deployed and smoke-proven | Not designed |
| 5 Feedback | Real use: users, bug reports, logs | Idea Drafts and bug reports, which go back to Planning | Not designed |

Each phase hands exactly one thing to the next (its handover): the output of one phase is the input of the next. Delivery repeats once per Milestone. Feedback's Idea Drafts become new ideas, which closes the loop back to Planning. The owner asked that diagrams of the phases show these connections and the direction of flow.

Points for the owner, with the manager's recommendation:

- **Decomposition as its own phase** rather than a part of Planning: it can be run again when the spec changes, without repeating the interview. Recommended.
- **Release and Feedback inside the factory**: without them the factory ends at a merge and never learns whether the software works for its users. Recommended, kept small.

## A5. Process Element Template (proposed by the manager)

Every Phase, Stage and Step is a Process Element and is described with these fields. A level may add fields; it never drops one. A field that does not apply says "none" and why.

| Field | Holds |
|---|---|
| Name | A name that explains itself (the naming rule) |
| Purpose | One line: why it exists |
| Accepts | Its input, by named kind |
| Produces | Its output, the handover to the next element |
| Run by | The role that runs it |
| Contains | Its child elements, in order (Stages of a Phase, Steps of a Stage); none for a Step |
| Done when | The exit check an agent can verify, and who approves, if anyone |
| Skills | Optional: the agent skills it works best with; it must run without them |

Extensions: a Phase adds nothing yet; a Stage may add Rounds (it repeats); a Step is the smallest unit and has no children.

## P1. Planning Input Kinds (proposed by the manager)

| Kind | From | Example |
|---|---|---|
| Owner Idea | The owner | "Add a gallery of past jobs" |
| User Feature Request | Users of the live software | "Let me reuse a prompt" |
| Bug Report | Users or Feedback | "Download fails for long videos" |
| Performance Report | Users or Feedback | "Jobs take minutes to start" |
| Spec Correction | Delivery, when it finds the spec wrong or missing a decision | "The spec never says what happens to a cancelled job" |

Machinery inputs are out, with self-improvement (A4).
