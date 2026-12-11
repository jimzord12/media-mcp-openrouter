# 1.7 🔁 When things repeat: attempt, Round, loop, ladder

> 🏭 **Factory Floor**: how the factory builds and maintains projects.

**The problem.** Work fails in two very different ways.

The **machine** fails: a crash, a reboot, out of memory. The work was fine; just do it again.

The **work** fails: a test is red, a reviewer finds a problem. Doing it again unchanged is pointless; someone must fix it first.

The factory has a separate word for each kind of repeat, and a limit on each.

![Attempt, Round, loop and ladder](diagrams/c-repeat.svg)

| Word | Repeats because | The same instance? | Limit | Example |
|---|---|---|---|---|
| **Attempt** | The machine failed | Yes: the same instance, run again from its last commit | 2 reruns | Code Writing killed for lack of memory; attempt 2 starts clean |
| **Round** | The work was not good enough | No: a **new** instance, after a fix | Per loop (below) | Refereeing Round 1 red; Refereeing Fixes; Refereeing Round 2 |
| **Loop** | A run of Rounds | — | Refereeing: 3 red Rounds. Reviews and examinations: 1, 2 or 3, by the Rigor answer at init | Task 3's Refereeing: red, red, red, then `failed` |
| **Failure ladder** | A loop hit its limit | — | Ends in "stuck" | The Team lead decides; then the Manager; then the owner is told |

**HQ counts, agents decide.** HQ, not an agent, counts the Rounds and marks a loop `failed` at its limit (D58).

## 1.7.1 The failure ladder

One order, for every failed Step instance:

1. **A crash, reboot or out-of-memory kill:** rerun it, at most twice.
2. **A Task's first loop failure:** the Team lead decides: one retry, a different cut of the Tasks, or escalate to the Manager.
3. **Its second:** the Manager decides: a new attempt, split the Milestone, or send it back to Planning as a spec change.
4. **Its third:** the run is **stuck**. HQ sends the owner one Pushover with a summary.
5. **The owner decides only a choice that changes the product,** as a Blocker Decision.

> [!WARNING]
> **Watch out: "Round" has one more meaning.** In the interview, an **Interview Round** is one *topic* of questions, not a retry. It has no limit and cannot fail.

> [!NOTE]
> **Not decided yet:** what exactly a "retry" on the ladder runs again (only the Refereeing loop, the whole Task, or a Step the deciding role names; G6), and whether a failed Release that runs again is a new Release run or a new Round of the same one (G8). Both are on the open list for the testing session.

> [!TIP]
> **Why two words, attempt and Round?** They need opposite responses.
>
> A machine failure needs nothing but a rerun, so HQ does it alone.
>
> A work failure needs a fix and a decision, so it goes to a role, and its count climbs the ladder.
