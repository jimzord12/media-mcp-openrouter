# JZ Software Factory

> **Not in force.** The JZ Software Factory is being written beside [the Company protocol](../docs/company-protocol/README.md). Until [the Switch](#the-switch), agents work by the Company protocol and nothing in this file is a rule.

The JZ Software Factory ("the factory") is a framework for building software with agents and one owner. It takes a request from an idea to a live version, and it brings what real use shows back in as new requests. It is opinionated: the roles, the Phases and the shape of every instruction are fixed. A project chooses only a few things for itself.

The factory is instructions that agents read. It has no scripts and no configuration parser.

Every term of the factory is defined once, in [the glossary](GLOSSARY.md).

## The Switch

The factory is written in this directory while the Company protocol stays in force. The Switch is the one pull request that puts the factory in force: the project's instruction files point at this directory, and the Company protocol is retired. Reverting that pull request restores the Company protocol.

Until the Switch, every file here starts with the status line shown in [the writing conventions](writing-conventions.md#status-line).

## Factory Core and Project Choices

The factory has two parts, and every file belongs to exactly one.

| Part | Holds | Where it lives | Who changes it |
|---|---|---|---|
| Factory Core | The roles, the Phases with their Stages and Steps, the templates, the glossary and the writing conventions | This directory | The factory, for every project at once |
| Project Choices | What one project chooses: its Skill Pack, its default Task Way and its Rigor Level | One file in the project, outside this directory, written from [the Project Choices Template](templates/project-choices-template.md) | The project |

Two rules keep the parts apart:

- **The Factory Core never names a project.** No file in this directory holds a project's name, its paths or its product. An example in the Factory Core is generic. This is what lets a second project use the same directory unchanged.
- **A project changes its Project Choices, not the Factory Core.** When a project needs something the Factory Core does not allow, that is a change to the factory, made here for every project.

The list of Project Choices is short on purpose. The factory grows from one working project, so a choice is added only when a real project needs it.

## The five Phases

The factory is a loop of five Phases. Each Phase hands exactly one thing to the next: its Handover. What one Phase produces is what the next one accepts.

```mermaid
flowchart LR
    Pool["Work Request Pool"] -->|"the owner picks a Release Batch"| Planning["● 1 Planning"]
    Planning -->|"Approved Spec"| Decomposition["○ 2 Decomposition"]
    Decomposition -->|"Milestone Map"| Delivery["○ 3 Delivery, once per Milestone"]
    Delivery -->|"merged Milestones"| Release["● 4 Release"]
    Release -->|"live version"| Feedback["○ 5 Feedback"]
    Feedback -->|"Work Requests"| Pool
```

Legend: ● the owner is always needed in this Phase. ○ the owner is needed only on some paths. No dot: the owner takes no part. See [the Owner Needed Marker](writing-conventions.md#owner-needed-marker).

| Phase | Accepts | Produces, its Handover |
|---|---|---|
| 1 Planning | A Release Batch: the Work Requests the owner picked from the Work Request Pool | An Approved Spec: one file in the repository |
| 2 Decomposition | The Approved Spec | The Milestone Map: the Milestones in order, each linked to the spec sections it delivers |
| 3 Delivery | One Milestone from the Milestone Map | That Milestone merged, with its milestone report |
| 4 Release | Every Milestone of the Release Batch, merged | A live version, deployed and proven by a smoke Proof Walk |
| 5 Feedback | Real use of the live version: what users report, what the logs show, the owner's notes | Work Requests in the Work Request Pool |

- Delivery runs once for each Milestone on the Milestone Map. Release starts when the last one is merged.
- Feedback closes the loop. Its Work Requests wait in the Work Request Pool until the owner picks a new Release Batch.
- A Phase may also send a Work Request back to the pool on its own. The Phase's file says when.

## Where things are

| You need | Read |
|---|---|
| What a term means | [GLOSSARY.md](GLOSSARY.md) |
| How to write or change a factory file: the status line, Tunable Values, the Owner Needed Marker | [writing-conventions.md](writing-conventions.md) |
| The fields every Phase, Stage and Step is described with | [templates/process-element-template.md](templates/process-element-template.md) |
| The form for a Phase, a Stage or a Step | [templates/phase-template.md](templates/phase-template.md), [templates/stage-template.md](templates/stage-template.md), [templates/step-template.md](templates/step-template.md) |
| The form for a project's own choices | [templates/project-choices-template.md](templates/project-choices-template.md) |

Two folders are reserved for files that are not written yet. A file added there gets its row in the table above in the same change.

| Folder | Will hold | Written from |
|---|---|---|
| `phases/` | One file for each Phase, named after it (`phases/planning.md`). The file describes the Phase, then each of its Stages, then each Stage's Steps. | The Phase, Stage and Step Templates |
| `roles/` | One file for each role, named after it (`roles/team-lead.md`): what the role does, what it decides, and what it sends up. | No template yet |
