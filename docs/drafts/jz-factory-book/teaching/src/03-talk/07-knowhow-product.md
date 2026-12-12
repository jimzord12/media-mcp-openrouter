# 3.7 Know-how and the product, into the Run

> 🏭 **Factory Floor**: how the factory builds and maintains projects.

### The problem

The Run needs two things it does not own: the recipe (from [Know-how](../02-components/08-know-how.md)) and the plan of the product (from Product definition, [3.4](04-contexts.md)).

## 3.7.1 From Know-how

### What crosses

| What crosses | To | What it holds | Example |
|---|---|---|---|
| **The Playbook's graph**, of the batch's pinned version | The Run | Each Step's role, inputs, outputs, allowed Outcomes and next Steps; the Round limit from the Rigor answer | After Refereeing ends `red-tester`, the next Step is Refereeing Fixes by the Tester |
| **The context pack**, on `hq step start` | The agent | Its role file, the Step's instructions, at most one skill, the golden-path guides, and the project's inputs, read from the mirror at a commit HQ names | Task 3's Code Writing gets the test-driven development skill |
| **Pins**, when a batch's branch is created | The batch | The factory package version, the image and the Claude Code version it runs with | `skeleton`'s branch is created with the factory version of that day |

### What it is not

**Not a live link.** The Run reads the Playbook of the batch's **pinned** version, not whatever is newest: a new factory version applies from the next Milestone.

> [!TIP]
> **Why one pack for every agent?** DDD calls this an **open host service**: one documented way in, for every client.
>
> Every engine gets the same pack from `hq step start`, so a Step behaves the same on Claude Code today and on Codex later.

> [!EXAMPLE]
> Task 3's Code Writing: `hq step start` returns the Implementer's role file, the Code Writing instructions, the test-driven development skill, the Hono and Drizzle guides, and Task 3's contract with the Tester's test names (not their code).

## 3.7.2 From Product definition

### What crosses

| What crosses | How | Example |
|---|---|---|
| **Brief Approval** | The owner's own act (`jzf brief approve`, or **Approve brief**), straight to HQ. HQ starts the Architect and the first Manager | The owner approves Finish Line's Product Brief in the Web App |
| **The Approved Spec and the Milestone Map** | Merged into `main` at Plan Merge. The Run starts batches and Milestones from them | `skeleton`, and its Milestones in order (M1 sign-in, M2 repository list, M3 deploy path), come from the map |
| **The Tasks** | Task Cutting's cut, for the Milestone's Build | M2 is cut into three Tasks |
| **A spec change** | The other way: `hq start architect --change <ref>`, from the ladder or an owner fix request | Had Task 3's Refereeing loop failed twice, the Manager could send it back to Planning as a spec change: the Architect's change lands here |

### What it is not

**Not read by HQ.** HQ carries these files and approvals, and starts work from them, but never judges what they say ([3.4.1](04-contexts.md)).

> [!NOTE]
> **Not decided yet (G11):** how HQ *learns* the work tree (the planned batches, the Milestones and their order, the Tasks) without reading the spec's meaning.
>
> The options: HQ reads a structured part of the map; the roles declare each item through `hq`; or HQ learns each item only when it starts. For slice 2.

> [!EXAMPLE]
> When M2 begins, Task Cutting cuts it into three Tasks; the third is "list the user's repositories, newest first".
>
> From then on, the Run starts each Task's Steps in turn.
