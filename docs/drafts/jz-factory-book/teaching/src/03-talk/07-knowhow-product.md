# 3.7 Know-how and the product, into the Run

> 🏭 **Factory Floor**: how the factory builds and maintains projects.

**The problem.** The Run needs two things it does not own: the recipe (from Know-how) and the plan of the product (from Product definition).

## 3.7.1 From Know-how

| What crosses | To | What it holds |
|---|---|---|
| **The Playbook's graph**, of the batch's pinned version | The Run | Each Step's role, inputs, outputs, allowed Outcomes and next Steps; the Round limit from the Rigor answer |
| **The context pack**, on `hq step start` | The agent | Its role file, the Step's instructions, at most one skill, the golden-path guides, and the project's inputs, read from the mirror at a commit HQ names |
| **Pins**, when a batch's branch is created | The batch | The factory package version, the image and the Claude Code version it runs with |

**Example.** Task 2's Code Writing: `hq step start` returns the Implementer's role file, the Code Writing instructions, the test-driven development skill, the Hono and Drizzle guides, and Task 2's contract with the Tester's test names (not their code).

> [!TIP]
> **Why one pack for every agent?** DDD calls this an **open host service**: one documented way in, for every client.
>
> Every engine gets the same pack from `hq step start`, so a Step behaves the same on Claude Code today and on Codex later.

## 3.7.2 From Product definition

| What crosses | How |
|---|---|
| **Brief Approval** | The owner's own act (`jzf brief approve`, or **Approve brief**), straight to HQ. HQ starts the Architect and the first Manager |
| **The Approved Spec and the Milestone Map** | Merged into `main` at Plan Merge. The Run starts batches and Milestones from them |
| **The Tasks** | Task Cutting's cut, for the Milestone's Build |
| **A spec change** | The other way: `hq start architect --change <ref>`, from the ladder or an owner fix request |

> [!NOTE]
> **Not decided yet (G11):** how HQ *learns* the work tree (the planned batches, the Milestones and their order, the Tasks) without reading the spec's meaning.
>
> The options: HQ reads a structured part of the map; the roles declare each item through `hq`; or HQ learns each item only when it starts. For slice 2.
