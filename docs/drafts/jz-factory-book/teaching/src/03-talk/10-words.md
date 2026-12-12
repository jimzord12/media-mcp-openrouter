# 3.10 Words that change meaning at a border

> 🏭 **Factory Floor**: how the factory builds and maintains projects.

### The problem

A word that means one thing in one area and another next door causes quiet mistakes.

### The words to watch

| Word | Its meanings, by area | Example |
|---|---|---|
| **Start** | Run: a Step instance becomes running (`hq step start`). Runtime: a container or a pane appears (`hq start …`). Also the Start Check, a machine Step | `hq start engineer implementer --task 3` opens a pane; `hq step start` then starts Code Writing in it |
| **Brief** | Product definition: the **Product Brief**. Know-how: a Step's instructions in the Playbook. The context pack, which "is the brief" an agent gets | Finish Line's Product Brief vs the Code Writing brief |
| **Step** | Know-how: a Playbook definition. Run: short for a Step instance. Shipyard: one of the bootstrap's four steps | "Refereeing" (the Step) vs "Refereeing, Round 2, on Task 3" (an instance) |
| **Round** | Run: one pass of a loop. Product definition: an Interview Round, one topic. Shipyard: a design review (R3, R4) | Refereeing Round 2 vs one Interview Round, on one topic of Finish Line |
| **Records** | Run: work records. Custody: the Records machine Step, the keeper's own commits, the `records` branch | The work record `step.finished` for Task 3's Code Writing vs M2's Records, committed by the Git keeper |
| **Milestone, Task** | Floor: work items with branches and Team leads. Shipyard: Backlog.md items | M2, with its branch and Team lead, vs a to-do item in the factory's own backlog |
| **Agent, role** | Runtime: an agent is a model running in a pane. Run and Know-how: a role is what the agent is told to be | The model in a pane vs "the Implementer" it is told to be |

### Good to know

**The habit to build:** when a word could mean two things, ask "in which area?" first.

> [!TIP]
> **This list is the "ubiquitous language" at work.** In DDD, the goal is one word, one meaning, inside each area.
>
> Where a word *must* cross a border, the book says which meaning it carries.

> [!EXAMPLE]
> "Task 3 started" could mean the Implementer's pane appeared (Runtime), or that Task 3's first Step instance became running (Run).
>
> Ask "in which area?", and the sentence has one meaning again.
