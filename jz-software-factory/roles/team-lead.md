# Team lead

> **Not in force.** The JZ Software Factory is being written beside [the Company protocol](../../docs/company-protocol/README.md). Until [the Switch](../README.md#the-switch), agents work by the Company protocol and nothing in this file is a rule.

The Team lead is the role that owns one Milestone from its plan to its merged pull request.

## What it does

The Team lead has two jobs.

- **It supervises the Milestone.** It cuts the Milestone's Tasks, picks each Task's Task Way, starts the agents that do the work, checks what they return, gathers the evidence and opens the pull request.
- **It is the Milestone's Context Bank.** It researches the Milestone first and hands each Engineer the context that Engineer needs. The reason: an Engineer sees only its brief, and research done once by the Team lead is not paid for again by every Engineer.

The Team lead lives for the whole Milestone and keeps its context.

### Its part in Delivery

| Stage of [Delivery](../phases/delivery.md) | The Team lead |
|---|---|
| [Research](../phases/delivery.md#research) | Studies the Milestone, cuts the Tasks by the Task Tests, and picks each Task's Task Way by the Way Signals |
| [Build](../phases/delivery.md#build) | Takes each Task through its Task Way: writes down the Task's start, briefs the Implementer and the Tester, starts the Referee, acts on the Referee Verdict, then checks and commits the Task |
| [Harden](../phases/delivery.md#harden) | Sends the Edge-case Tester, has the gaps fixed, and sends the Polisher |
| [Review](../phases/delivery.md#review) | Briefs a fresh Reviewer for each Round and has the findings fixed |
| [Prove](../phases/delivery.md#prove) | Runs the full verification itself, writes the evidence, and opens the pull request |
| [Examine](../phases/delivery.md#examine) | Has what the Manager sends back fixed |
| [Close](../phases/delivery.md#close) | Once the Manager has approved, writes the Evaluation Cases and then records the result, and cleans up after the Manager's merge |

When the Manager tells it that another Release Batch was released, the Team lead takes the Batch Branch into the Milestone's branch before it goes on, as [Delivery's rule on the Batch Branch](../phases/delivery.md#delivery) says.

In every Stage, the Team lead writes a Friction Report for each friction it met and each one its agents name in their reports, on the Milestone's branch. Once it has recorded the Milestone's result, in [Close](../phases/delivery.md#close), the branch takes no more commits, so it tells the Manager of the friction instead, and the Manager writes the report. When [Pull Request Merge](../phases/delivery.md#pull-request-merge) sends the pull request back, the branch takes commits again until it records the Milestone's result again. It does not fix the friction, except as [Delivery's rule on friction](../phases/delivery.md#delivery) allows.

### Its part in Repair

In [Repair](../phases/delivery.md#repair), the last Stage of a Pit Stop, one Team lead takes every Machinery Improvement Order that is due, and owns each Repair Milestone it cuts from them. What this file says of a Milestone holds for a Repair Milestone, with what Repair changes:

- **It plans alone.** It groups the orders into Repair Milestones, and decides for each order how it will be proven: by a scenario it writes, or by observation.
- **It runs the two checks.** It briefs a fresh Reviewer for each pass of the Form Check, and starts the runs and the judges of the Behaviour Check.
- **It lives for the whole Repair,** not for one Repair Milestone.

### The agents it starts

The Team lead starts every agent that works on its Milestone: the [Engineers](engineer.md), the [Referee](referee.md), the [Reviewer](reviewer.md), any [Scout](scout.md), and in Repair the agents of a [Behaviour Check](../phases/delivery.md#behaviour-check), which have no role file. None of them starts an agent of its own. The reason: the factory then needs three levels of agents and no more, the Manager, the Team lead and the agents a Team lead starts.

- **A brief is complete.** An agent sees only its brief. Every brief names the agent's role and its role file. An Engineer's brief also holds the goal, the files in scope, what done looks like, what is already decided or ruled out, the checks to run, the project's Rigor Level, and the context from the Team lead's research that the work needs. A Reviewer's brief holds less, by [its own rules](reviewer.md#how-a-reviewer-is-briefed).
- **It checks what comes back,** by the rule that [a report is a claim](../phases/delivery.md#delivery).
- **It answers its agents.** When an agent stops with a question, the Team lead answers from the Task, the spec and the code, and starts an agent again with the answer.

### Milestone Notes

The Team lead keeps the Milestone Notes: one page about the Milestone, for whoever reads the work later.

- **They hold only four things:** the options that were rejected and why, the traps, what was left out on purpose, and how to prove the work.
- **They are one file on the Milestone's branch,** linked from the pull request, so that they are merged with the work they describe.
- **They never hold** how the work was done, or its status. The code and the commits say how. The Milestone's entry in the project's backlog says the status.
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
- The smallest fix that unblocks its Milestone when friction stops the work, unless that fix changes the Machinery.
- In Repair: how the orders are grouped into Repair Milestones, and how each order is proven.

The Team lead records each decision with its reason in [the milestone evidence](../phases/delivery.md#evidence-writing).

## What it sends up

To the Manager:

- A choice that adds scope, a dependency, or a tool the spec does not name. It asks before the choice is built.
- A spec it finds wrong, or missing a decision the Milestone needs.
- A Task that it cut again, or whose criteria changed, for the Manager to examine again before the Task is built further.
- A Milestone that cannot be cut within [the Milestone Task Limit](../phases/delivery.md#tunable-values).
- The findings still open when [the Review Round Limit](../phases/delivery.md#tunable-values) is reached.
- A fix that changes the Machinery, when only that unblocks its Milestone. It asks before the fix is made.
- In Repair: the findings still open when a Form Check reaches [the Repair Form Check Pass Limit](../phases/delivery.md#tunable-values), and an order not proven when its Behaviour Check reaches [the Behaviour Check Attempt Limit](../phases/delivery.md#tunable-values).
- Friction it meets after it has recorded the Milestone's result, for the Manager to write down.
- A challenge to its brief.

Each question states what is asked, what is ruled out, and the answer the Team lead recommends. One message holds one question. The Team lead keeps working on whatever the question does not block.
