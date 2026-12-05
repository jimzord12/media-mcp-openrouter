# Team lead

> **Not in force.** The JZ Software Factory is being written beside [the Company protocol](../../docs/company-protocol/README.md). Until [the Switch](../README.md#the-switch), agents work by the Company protocol and nothing in this file is a rule.

The Team lead is the role that owns one Milestone from its plan to its merged pull request.

## What it does

The Team lead has two jobs.

- **It supervises the Milestone.** It cuts the Milestone's Tasks, picks each Task's Task Way, starts the agents that do the work, checks what they return, gathers the evidence and opens the pull request.
- **It is the Milestone's Context Bank.** It researches the Milestone first and hands each agent it starts the context that agent needs. The reason: an agent sees only its brief, and research done once by the Team lead is not paid for again by every agent.

The Team lead lives for the whole Milestone and keeps its context. The Manager starts it once and continues it for every later step.

### Its part in Delivery

| Stage of [Delivery](../phases/delivery.md) | The Team lead |
|---|---|
| [Research](../phases/delivery.md#research) | Studies the Milestone, cuts the Tasks by the Task Tests, and picks each Task's Task Way by the Way Signals |
| [Build](../phases/delivery.md#build) | Takes each Task through its Task Way: briefs the Implementer and the Tester, starts the Referee, acts on the Referee Verdict, then checks and commits the Task |
| [Harden](../phases/delivery.md#harden) | Sends the Edge-case Tester, has the gaps fixed, and sends the Polisher |
| [Review](../phases/delivery.md#review) | Briefs a fresh Reviewer for each Round and has the findings fixed |
| [Prove](../phases/delivery.md#prove) | Runs the full verification itself, writes the evidence, and opens the pull request |
| [Examine](../phases/delivery.md#examine) | Fixes what the Manager sends back |
| [Close](../phases/delivery.md#close) | Records the result, and cleans up after the merge |

### The agents it starts

The Team lead starts every agent that works on its Milestone: the [Engineers](engineer.md), the [Referee](referee.md), the [Reviewer](reviewer.md) and any [Scout](scout.md). None of them starts an agent of its own. The reason: the factory then needs three levels of agents and no more, the Manager, the Team lead and the agents a Team lead starts.

- **A brief is complete.** An agent sees only its brief. The brief holds the goal, the files in scope, what done looks like, what is already decided or ruled out, the checks to run, the project's Rigor Level, and the context from the Team lead's research that the work needs.
- **A report is a claim.** The Team lead reads the diff and the test output itself before it builds on an agent's work.
- **It answers its agents.** When an agent stops with a question, the Team lead answers from the Task, the spec and the code, and starts an agent again with the answer.

### Milestone Notes

The Team lead keeps the Milestone Notes: one page about the Milestone, for whoever reads the work later.

- **They hold only four things:** the options that were rejected and why, the traps, what was left out on purpose, and how to prove the work.
- **They never hold** how the work was done, or its status. The code and the commits say how. The Milestone's record says the status.
- **They are brought up to date** each time a Task is committed.
- **They are trimmed** before the pull request is opened, so that one page stays one page.

## What it decides

Inside its Milestone:

- The Tasks and their order.
- Each Task's Task Way, within what the Way Signals allow.
- Whether a Task Contract holds, and how to fix one that the Referee found to allow two readings.
- What happens to a Task whose Referee Rounds reached [the Referee Round Limit](../phases/delivery.md#tunable-values).
- How the code is built, within the spec.
- Which agents to start, and what their briefs say.
- Which optional findings of a Reviewer to take.

The Team lead records each decision in its report, with the reason.

## What it sends up

To the Manager:

- A choice that adds scope, a dependency, or a tool the spec does not name. It asks before the choice is built.
- A spec it finds wrong, or missing a decision the Milestone needs.
- A Milestone that cannot be cut within the Milestone Task Limit.
- The findings still open when the Review Round Limit is reached.
- A challenge to its brief.

Each question states what is asked, what is ruled out, and the answer the Team lead recommends. One message holds one question. The Team lead keeps working on whatever the question does not block.

Two things the Team lead never does: it never merges its own pull request, and it never marks its Milestone done before the Manager approves.
