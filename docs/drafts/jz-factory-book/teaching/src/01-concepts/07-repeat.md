# 1.7 🔁 When things repeat: attempt, Round, loop, ladder

> 🏭 **Factory Floor**: how the factory builds and maintains projects.

### The problem

Work fails in two very different ways.

The **machine** fails: a crash, a reboot, out of memory. The work was fine; just do it again.

The **work** fails: a test is red, a reviewer finds a problem. Doing it again unchanged is pointless; someone must fix it first.

The factory has a separate word for each kind of repeat, and a limit on each.

### How to read the diagram

Two columns, one per kind of failure. The left one is the machine failing; the right one is the work failing, and it climbs further.

![Attempt, Round, loop and ladder](../diagrams/c-repeat.d2)

### The four words

| Word | Repeats because | The same instance? | Limit | Example |
|---|---|---|---|---|
| **Attempt** | The machine failed | Yes: the same instance, run again from its last commit | 2 reruns | A reboot kills Task 3's Code Writing; attempt 2 starts from its last commit |
| **Round** | The work was not good enough | No: a **new** instance, after a fix | Per loop (below) | Refereeing Round 1 red; Refereeing Fixes; Refereeing Round 2 |
| **Loop** | A run of Rounds | — | Refereeing: 3 red Rounds. Reviews and examinations: 1, 2 or 3, by the project's Rigor answer (how thorough the checks are, chosen at `jzf init`) | Had Task 3's Refereeing gone red three times: `failed` |
| **Failure ladder** | A loop hit its limit | — | Ends in "stuck" | The Team lead decides; then the Manager; then the owner is told |

### Good to know

**HQ counts, agents decide.** HQ, not an agent, counts the Rounds and marks a loop `failed` at its limit (D58).

> [!WARNING]
> **Watch out: "Round" has one more meaning.** In the interview, an **Interview Round** is one *topic* of questions, not a retry. It has no limit and cannot fail.

> [!EXAMPLE]
> Task 3's Refereeing Round 1 ends red: the Tester's side has the problem. A Refereeing Fixes runs for the Tester, then Refereeing Round 2, a new instance, ends green ([1.9](09-follow.md)).
>
> Earlier, a reboot killed Task 3's Code Writing. That was an attempt, not a Round: the same instance ran again, and no limit on the work was touched.

## 1.7.1 The failure ladder

### What it is

One order, for every failed Step instance:

1. **A crash, reboot or out-of-memory kill:** rerun it, at most twice.
2. **A Task's first loop failure:** the Team lead decides: one retry, a different cut of the Tasks, or escalate to the Manager.
3. **Its second:** the Manager decides: a new attempt, split the Milestone, or send it back to Planning as a spec change.
4. **Its third:** the run is **stuck**. HQ sends the owner one Pushover (a phone notification) with a summary.
5. **The owner decides only a choice that changes the product,** as a Blocker Decision.

### What it is not

A way to hand the owner technical problems. Each rung is a role's decision; the owner sees only a stuck run, or a choice that changes the product.

> [!NOTE]
> **Not decided yet:** what exactly a "retry" on the ladder runs again (only the Refereeing loop, the whole Task, or a Step the deciding role names; G6), and whether a failed Release that runs again is a new Release run or a new Round of the same one (G8). Both are on the open list for the testing session.

> [!TIP]
> **Why two words, attempt and Round?** They need opposite responses.
>
> A machine failure needs nothing but a rerun, so HQ does it alone.
>
> A work failure needs a fix and a decision, so it goes to a role, and its count climbs the ladder.

> [!EXAMPLE]
> Had Task 3's Refereeing gone red three times, its loop would have failed. The Team lead would decide first: one retry, a different cut of M2's Tasks, or escalate to the Manager.
