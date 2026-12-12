# 4.4 One Task, through Contract First

> 🏭 **Factory Floor**: how the factory builds and maintains projects.

### The problem

An agent that writes both the code and its tests can make them agree with each other and still be wrong.

And an interface mistake found late costs a rebuild.

### What it is

**Contract First** answers both, in this order:

1. A **contract**: the Task's interface, agreed and checked.
2. Tests written *blind*, before any code exists.
3. The code.
4. An independent **Referee**, who runs everything and names whose side failed.

### The setting

Finish Line, M2, Task 3: "list the user's repositories, newest first".

![One Task through Contract First](../diagrams/f4-task.d2)

### Step by step

1. **The Team lead starts the Implementer** (`hq start engineer implementer --task 3`) for **Contract Writing**.
2. **The Implementer finishes** with the contract: the function names, inputs and outputs, error cases.
3. **Contract Examination.** The Team lead checks the contract against the Task's criteria, and finishes with `approve` (or `reject`, naming the Step to rerun).
4. **The Team lead starts the Tester** for **Blind Test Writing.**
5. **The Tester finishes:** tests from the contract and the criteria, each one failing, since no code exists yet.
6. **Code Writing.** The Implementer writes the code.
7. **The Implementer finishes.**
8. **The Team lead starts the Referee** for Refereeing, Round 1.
9. **The Referee runs everything** in the container and finishes with an **Outcome**: here `red-tester` (the tests are at fault, not the code).
10. **HQ derives the next Step** from the Playbook's graph and the Outcome: Refereeing Fixes, for the Tester. It tells the Team lead (`step.ready`).
11. **The Team lead has the Tester fix the tests.**
12. **The Tester finishes the fix.**
13. **Refereeing, Round 2.**
14. **The Referee finishes `green`.**
15. **All the Task's Steps are done,** so the Task rolls up to done (1.6.3), and the next Task is ready.

### Who decides what

Agents decide *who* works: the Team lead starts each Engineer.

HQ keeps *the count*: it derives the next Step and counts the Rounds.

### What it is not

***The Referee fixes nothing.*** It runs the tests and names the side that must fix. Had Round 1 ended `red-implementer`, the fix would have gone to the Implementer instead.

> [!WARNING]
> **Three red Refereeing Rounds and the Step fails.** HQ, not an agent, marks it `failed`. Then the ladder of 1.7.1 begins: the Team lead decides first, the Manager second.

### Good to know

**Cost.** About 5 Steps per Task, plus 2 per extra Refereeing Round.

> [!TIP]
> **Why the Tester never sees the code.** In Contract First, the code does not exist yet when the tests are written. Tests shaped by the code tend to test what the code does, not what it should do.

> [!NOTE]
> **"Start (via HQ)" in the diagram.** Every agent start goes through HQ, which checks the rules and creates the pane. How a pane is bound to its role and its Step instance is open (G13), for slice 2.

> [!EXAMPLE]
> Task 3 took 7 Step instances: the 5 Steps, plus one Refereeing Fixes and one more Refereeing Round, because Round 1 ended `red-tester`.
>
> Round 2 ended `green`, so Task 3 is done, and M2 can move on to Harden.
