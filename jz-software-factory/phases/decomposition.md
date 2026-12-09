# Decomposition

| Field | Value |
|---|---|
| Purpose | Cut the Approved Spec into Milestones, in an order that Delivery can take one at a time |
| Accepts | The Approved Spec |
| Produces | The Milestone Map: the Milestones in order, each linked to the spec sections it delivers |
| Run by | The Solutions Architect |
| Contains | 1 Spec and Code Survey, 2 Milestone Slicing, 3 Milestone Map Approval |
| Done when | The Milestone Map records the explicit yes of its approver, the owner or the Manager as [Milestone Map Approval](#milestone-map-approval) says, and each of its Milestones is recorded in the project's backlog |
| Skills | none: the Steps name their skills |

- **Decomposition produces the Milestone Map only. It does not cut Tasks.** Each Milestone's Tasks are cut just in time, by its [Team lead](../GLOSSARY.md#roles) in the Research Stage of [Delivery](../GLOSSARY.md#delivery), and the Manager examines them. The reason: Tasks cut up front for a later Milestone go stale as the earlier Milestones change the code, and they would be cut without the context a Team lead builds in Research.
- **Who runs it.** [The Solutions Architect](../roles/solutions-architect.md) runs the Spec and Code Survey and Milestone Slicing, in the same session in which it ran Planning, because that session already holds the context. [The Manager](../GLOSSARY.md#roles) examines the Draft Milestone Map, and is the approver when [Milestone Map Approval](#milestone-map-approval) says so.
- **Decomposition runs again whenever the spec changes.** A new Approved Spec for the same Release Batch, as after a Spec Correction, goes through Decomposition again. This is why Decomposition is a Phase of its own and not a part of Planning. Such a run changes only what the changed spec sections touch:

  | The changed section belongs to | The run |
  |---|---|
  | A Milestone already merged | Leaves that Milestone as it is, and cuts a new Milestone for the change |
  | The Milestone under way, which waits on the correction | Gives that Milestone the changed section and updates its entry in the project's backlog. It then continues |
  | A Milestone not yet started | Changes that Milestone in place and updates its entry |

  Every other Milestone keeps its place and its entry.
- **Every Stage and Step reads the Approved Spec.** It is a file in the repository, so each element reads it beside what it accepts. The Accepts fields name only what the element before hands on.
- **What Decomposition pushes is read first,** by [Delivery's rule on publishing](delivery.md#delivery), which holds in every Phase.

```mermaid
flowchart LR
    Survey["1 Spec and Code Survey"] -->|"Dependency Map"| Slicing["2 Milestone Slicing"]
    Slicing -->|"Draft Milestone Map"| Approval["○ 3 Milestone Map Approval"]
```

Legend: ● the owner is always needed in this Stage. ○ the owner is needed only on some paths. No dot: the owner takes no part.

## Spec and Code Survey

| Field | Value |
|---|---|
| Purpose | Know what depends on what, and where the risks are, before anything is cut |
| Accepts | The Approved Spec |
| Produces | The Dependency Map |
| Run by | The Solutions Architect, which may start Scouts |
| Contains | 1 Spec and Code Reading, 2 Dependency Mapping |
| Done when | Every section of the spec appears on the Dependency Map |
| Skills | none: the Steps name their skills |

### Spec and Code Reading

| Field | Value |
|---|---|
| Purpose | Read the spec against the code as it is, not as it is remembered |
| Accepts | The Approved Spec |
| Produces | Reading notes: for each section of the spec, the code it touches and what could go wrong there |
| Run by | The Solutions Architect, which may start Scouts to look things up |
| Contains | none: a Step has no children |
| Done when | Every section of the spec has its reading notes |
| Skills | none: the Step is reading |

### Dependency Mapping

| Field | Value |
|---|---|
| Purpose | Turn the reading notes into the map that the cutting and the ordering work from |
| Accepts | The reading notes |
| Produces | The Dependency Map |
| Run by | The Solutions Architect |
| Contains | none: a Step has no children |
| Done when | Every section of the spec is on the Dependency Map, with what it depends on and its risks |
| Skills | `planning-and-task-breakdown`. Without it: for each section of the spec, write which other sections and which existing code must be in place first, and what is risky about it |

## Milestone Slicing

| Field | Value |
|---|---|
| Purpose | Cut the spec into Milestones that can each be delivered and shown on their own |
| Accepts | The Dependency Map |
| Produces | The Draft Milestone Map |
| Run by | The Solutions Architect |
| Contains | 1 Milestone Cutting, 2 Milestone Ordering |
| Done when | Each Milestone on the Draft Milestone Map has its links to the spec sections it delivers, its proof idea and its dependencies |
| Skills | none: the Steps name their skills |

### Milestone Cutting

| Field | Value |
|---|---|
| Purpose | Make each Milestone a vertical piece of the spec, so that it ends in something that works |
| Accepts | The Dependency Map |
| Produces | The Milestones, not yet in order, each with its spec links, its proof idea, and what its spec sections depend on and risk |
| Run by | The Solutions Architect |
| Contains | none: a Step has no children |
| Done when | Each Milestone links to the spec sections it delivers, has a proof idea, and carries what the Dependency Map says its sections depend on and risk. Every success criterion of the spec belongs to exactly one Milestone |
| Skills | `planning-and-task-breakdown`. Without it: cut so that each Milestone goes through every layer it needs and ends in something that can be shown working, never one layer across the whole spec |

- **Vertical.** A Milestone delivers something a Proof Walk can show. Its proof idea says, in a line or two, what that Proof Walk will show.
- **Small enough.** A Milestone is expected to fit within the Milestone Task Limit, a Tunable Value of [Delivery](delivery.md#tunable-values). A Milestone that looks larger is cut in two. The Solutions Architect only estimates here: it cuts no Tasks.

### Milestone Ordering

| Field | Value |
|---|---|
| Purpose | Put the Milestones in the order Delivery takes them |
| Accepts | The Milestones, not yet in order, each with its spec links, its proof idea, and what its spec sections depend on and risk |
| Produces | The Draft Milestone Map |
| Run by | The Solutions Architect |
| Contains | none: a Step has no children |
| Done when | The Milestones are numbered in order, each names the Milestones it depends on, and none comes before one it depends on |
| Skills | none: the order follows the rule below |

The riskiest Milestone comes first, as far as the dependencies allow. The reason: a risk that proves real is cheapest to meet before other Milestones are built on it.

## Milestone Map Approval

| Field | Value |
|---|---|
| Purpose | Stop a Milestone Map that drops or doubles part of the spec, or that cannot be delivered in its order |
| Accepts | The Draft Milestone Map |
| Produces | The Milestone Map |
| Run by | A fresh Reviewer, the Manager, the approver, then the Solutions Architect |
| Contains | 1 Milestone Map Review, 2 Milestone Map Examination, 3 Milestone Map Sign-off, 4 Milestone Recording |
| Done when | The Milestone Map records the approver's explicit yes, and each of its Milestones is recorded in the project's backlog |
| Skills | none: the Steps name their skills |
| Rounds | One Round is one pass through the first three Steps, with a new fresh Reviewer. A finding in the Milestone Map Review or the Milestone Map Examination, or a no from the approver, ends the Round: the Solutions Architect corrects the Draft Milestone Map, and the corrected Draft Milestone Map starts the next Round. The repeating ends with the approver's explicit yes, and Milestone Recording follows once. Past the Approval Round Limit, a Tunable Value of [Planning](planning.md#tunable-values), the Manager may grant each next Round itself while [the findings fall](../GLOSSARY.md#the-framework) and no finding needs the owner's answer, as [Spec Approval](planning.md#spec-approval) says. The Manager takes what is still open to the owner when it grants no next Round: always when a Round's findings do not fall, when a finding needs the owner's answer, or at the Approval Round Ceiling. The owner then says how the Stage goes on |

**The approver** depends on what the run of Planning that produced the spec was for:

| Planning ran for | Approver | Why |
|---|---|---|
| A Release Batch that holds at least one Feature Request, Enhancement Request or Performance Report | The owner | The order in which things ship is a product choice |
| A Release Batch that holds only Bug Reports | The Manager | Such a spec usually makes one Milestone, so there is no order to choose |
| A Spec Correction, whatever the batch it corrects holds | The Manager | The same |

### Milestone Map Review

| Field | Value |
|---|---|
| Purpose | Have someone who did not cut the Milestones check them against the spec |
| Accepts | The Draft Milestone Map |
| Produces | The Draft Milestone Map, with the Reviewer's findings |
| Run by | A fresh Reviewer, started by the Manager |
| Contains | none: a Step has no children |
| Done when | The Reviewer's report says, for every success criterion of the Approved Spec, which one Milestone it belongs to, and says whether the order has a cycle. It lists each criterion with no Milestone or with more than one |
| Skills | none: the two checks are the whole review |

### Milestone Map Examination

| Field | Value |
|---|---|
| Purpose | Keep a Draft Milestone Map that is not ready away from the owner |
| Accepts | The Draft Milestone Map, with the Reviewer's findings |
| Produces | The Draft Milestone Map, examined by the Manager |
| Run by | The Manager |
| Contains | none: a Step has no children |
| Done when | The Manager has written down that it examined the Draft Milestone Map and has nothing to send back |
| Skills | none: the Manager examines by its own role |

### Milestone Map Sign-off

| Field | Value |
|---|---|
| Purpose | Get the one yes that lets Delivery start from the Milestone Map |
| Accepts | The Draft Milestone Map, examined by the Manager |
| Produces | The Milestone Map, approved |
| Run by | The approver |
| Contains | none: a Step has no children |
| Done when | The Milestone Map records who approved it and their explicit yes |
| Skills | none: the approver decides |

The Solutions Architect asks the approver for the yes and writes the answer on the Milestone Map. When the Manager is the approver, its yes follows its own Milestone Map Examination.

### Milestone Recording

| Field | Value |
|---|---|
| Purpose | Put the Milestones where Delivery takes them from |
| Accepts | The Milestone Map, approved |
| Produces | The Milestone Map |
| Run by | The Solutions Architect |
| Contains | none: a Step has no children |
| Done when | Every Milestone of the Milestone Map has an entry in the project's backlog, in the map's order, with its links to the spec sections it delivers |
| Skills | none: the Step copies what was approved |
