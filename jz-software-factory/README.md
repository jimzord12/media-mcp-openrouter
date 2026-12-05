# JZ Software Factory

> **Not in force.** The JZ Software Factory is being written beside [the Company protocol](../docs/company-protocol/README.md). Until [the Switch](#the-switch), agents work by the Company protocol and nothing in this file is a rule.

The JZ Software Factory is the framework in this directory: a fixed way to take software from a request to a live version and back to new requests, run by agents and one owner. "The factory" for short. It is opinionated: the roles, the Phases and the shape of every instruction are fixed. A project chooses only a few things for itself.

The factory is instructions that agents read. It has no scripts and no configuration parser.

Every term of the factory is defined once, in [the glossary](GLOSSARY.md).

## The Switch

The Switch is the one pull request that puts the factory in force in a project: the project's instruction files point at the factory's directory, and what the project worked by before is retired. Reverting that pull request restores it.

Until the Switch, every file here carries, directly under its title, the status line shown in [the writing conventions](writing-conventions.md#status-line).

## Factory Core and Project Choices

The factory has two parts, and every file belongs to exactly one.

| Part | Holds | Where it lives | Who changes it |
|---|---|---|---|
| Factory Core | The roles, the Phases with their Stages and Steps, the templates, the glossary, the writing conventions, the rules of Factory Evaluation and the Overlay Skills | This directory | The factory, for every project at once |
| Project Choices | What one project chooses for itself: the rows of the Project Choices Template, and nothing else | One file in the project, outside this directory, written from [the Project Choices Template](templates/project-choices-template.md) | The project |

Two rules keep the parts apart:

- **The Factory Core never names a project.** No file in this directory holds a project's name, its paths or its product. An example in the Factory Core is generic. This is what lets a second project use the same directory unchanged. The one exception is [the status line](writing-conventions.md#status-line), which the Switch removes.
- **A project changes its Project Choices, not the Factory Core.** When a project needs something the Factory Core does not allow, that is a change to the factory, made here for every project.

The list of Project Choices is short on purpose. The factory grows from one working project, so a choice is added only when a real project needs it.

## The five Phases

The factory is a loop of five Phases. Each Phase hands exactly one thing to the next: its Handover. The next Phase accepts that Handover, whole or one part at a time, as the table below says.

```mermaid
flowchart LR
    Planning["● 1 Planning"] -->|"Approved Spec"| Decomposition["○ 2 Decomposition"]
    Decomposition -->|"Milestone Map"| Delivery["○ 3 Delivery, once per Milestone"]
    Delivery -->|"merged Milestones"| Release["● 4 Release"]
    Release -->|"live version"| Feedback["5 Feedback"]
    Feedback -->|"Work Requests, from which the owner picks a Release Batch"| Planning
```

Legend: ● the owner is always needed in this Phase. ○ the owner is needed only on some paths. No dot: the owner takes no part. See [the Owner Needed Marker](writing-conventions.md#owner-needed-marker).

| Phase | Accepts | Produces, its Handover |
|---|---|---|
| 1 Planning | A Release Batch: the Work Requests the owner picked from the Work Request Pool | An Approved Spec: one file in the repository |
| 2 Decomposition | The Approved Spec | The Milestone Map: the Milestones in order, each linked to the spec sections it delivers |
| 3 Delivery | One Milestone from the Milestone Map | That Milestone merged, with its milestone report |
| 4 Release | Every Milestone of the Release Batch, merged | A live version, deployed and proven by a smoke Proof Walk |
| 5 Feedback | The live version, in real use | Work Requests in the Work Request Pool |

- Delivery takes the Milestone Map one Milestone at a time and runs once for each. A Pit Stop follows each Milestone. Release starts when every Milestone is through Delivery, its Pit Stop included, and accepts them all together.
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
| How a Release Batch becomes an Approved Spec: the Planning Paths, the approver, the Size Score and the Batch Size Cap | [phases/planning.md](phases/planning.md) |
| How an Approved Spec becomes the Milestone Map, and who approves it | [phases/decomposition.md](phases/decomposition.md) |
| How one Milestone is delivered: the Milestone Flow, what a Task is, the Task Ways, the Proof Walk | [phases/delivery.md](phases/delivery.md) |
| How friction is written down: the Friction Report | [phases/delivery.md](phases/delivery.md#delivery) |
| What follows each Milestone: the Pit Stop, the Impact scale, the states of a Friction Report, the Triage Cards and the owner's four outcomes | [phases/delivery.md](phases/delivery.md#agent-quick-triage) |
| How the Machinery is changed and proven: Repair, the Form Check and the Behaviour Check | [phases/delivery.md](phases/delivery.md#repair) |
| How a Release Batch becomes a live version: the Release Candidate, the owner's Deploy Approval, the merge into the main branch, the rollback, and what every other open Release Batch does after a Release | [phases/release.md](phases/release.md) |
| How real use becomes Work Requests: the signal list, Signal Triage, a Blocker, and the Size Score a Work Request gets when it enters the Work Request Pool | [phases/feedback.md](phases/feedback.md) |
| How real work is kept to measure changes to the factory: what an Evaluation Case is and where it lives, the Evaluation Benchmark, and what is not decided yet | [factory-evaluation.md](factory-evaluation.md) |
| The form for one Evaluation Case's file | [templates/evaluation-case-template.md](templates/evaluation-case-template.md) |
| How a Step's skill is changed, and how an installed skill is adapted | [templates/step-template.md](templates/step-template.md#changing-or-adapting-a-skill) |
| What the Manager does, decides and sends up | [roles/manager.md](roles/manager.md) |
| What the Product Analyst does, decides and sends up | [roles/product-analyst.md](roles/product-analyst.md) |
| What the Solutions Architect does, decides and sends up, and which technical choices are Stack Choices | [roles/solutions-architect.md](roles/solutions-architect.md) |
| What the Release Engineer does, decides and sends up | [roles/release-engineer.md](roles/release-engineer.md) |
| What a Team lead does, decides and sends up, and what its Milestone Notes hold | [roles/team-lead.md](roles/team-lead.md) |
| What every Engineer does, and each Engineer's job | [roles/engineer.md](roles/engineer.md), then [roles/implementer.md](roles/implementer.md), [roles/tester.md](roles/tester.md), [roles/edge-case-tester.md](roles/edge-case-tester.md), [roles/polisher.md](roles/polisher.md) |
| What the other agents a role starts do | [roles/referee.md](roles/referee.md), [roles/reviewer.md](roles/reviewer.md), [roles/scout.md](roles/scout.md) |

Two folders hold the Phases and the roles. A file added there gets its row in the table above in the same change. A third holds the Overlay Skills.

| Folder | Holds | Written from |
|---|---|---|
| `phases/` | One file for each Phase, named after it (`phases/planning.md`). The file describes the Phase, then each of its Stages, then each Stage's Steps. | The Phase, Stage and Step Templates |
| `roles/` | One file for each role, named after it (`roles/team-lead.md`): what the role does, what it decides, and what it sends up. | No template |
| `skills/` | One folder for each Overlay Skill, named after it. The folder exists once the factory has an Overlay Skill. | [The Step Template's rule for adapting a skill](templates/step-template.md#changing-or-adapting-a-skill) |
