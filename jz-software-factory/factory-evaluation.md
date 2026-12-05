# Factory evaluation

> **Not in force.** The JZ Software Factory is being written beside [the Company protocol](../docs/company-protocol/README.md). Until [the Switch](README.md#the-switch), agents work by the Company protocol and nothing in this file is a rule.

Factory Evaluation is measuring whether a change to the factory made it better or worse, in quality, speed and cost, by running real past work again. This file says what the factory keeps for it while the work is done: the Evaluation Cases, where each one lives, and the Evaluation Benchmark picked from them. It also says plainly what is not decided yet.

## Tunable values

| Name | Value | Meaning |
|---|---|---|
| Evaluation Benchmark Size | 10 | About how many Evaluation Cases are picked into the Evaluation Benchmark |
| Evaluation Benchmark Start | 2 | How many Release Batches must be released, counted from the Switch, before the Evaluation Benchmark is picked |

## What is captured

Every Task the factory works becomes an Evaluation Case, captured as it is worked, with no extra run. The reason: the real run already produced everything a case needs. The one exception is a Task that changes the Machinery, which is kept through the scenario that proves it, as [Scenarios of a Behaviour Check](#scenarios-of-a-behaviour-check) says.

Capture starts with the first Task worked after the Switch. Work done before the Switch has no case, because its Tasks did not have this form.

A case has three parts: the input, the Hidden Checks, and the measures of the real run.

**The input** is what a Replay is given:

- **The Task:** its criteria, its Task Way with its answers to the Way Signals, and its Task Contract when it has one.
- **The commit the Task started from:** the last commit of the Milestone's branch when the Task's first Assignment starts. The Team lead writes it in the Task's entry at that moment, as [Build](phases/delivery.md#build) says. The reason: a Task alone cannot be run again, because the code it ran on has moved on.

**The Hidden Checks** are the tests merged with a Task in its real run: the tests as they stand when the Milestone's pull request is merged, so after the Referee and the Review. They are:

- the tests written for the Task in Build;
- the tests that Harden and Review added for its criteria.

A test that checks the work of several Tasks belongs to the last of them in the order they were built. The reason: that Task's starting commit holds the work of the others. The Team lead sorts the tests by this rule when it writes the case.

The Hidden Checks are read at the commit the Manager approved: the last commit of the Milestone's branch before [Evaluation Case Recording](phases/delivery.md#evaluation-case-recording). The commits after it hold records only, as [Pull Request Merge](phases/delivery.md#pull-request-merge) checks, so the tests there are the tests that are merged.

A Replay never sees the Hidden Checks. They judge its result. The reason: a Replay writes its own code and its own tests, so its own tests cannot judge it. It is judged instead by tests already approved in the real run.

Contract First keeps the Hidden Checks usable, because the Task Contract fixes the names and shapes a Replay must use. For a Task worked Test First or Build then Test, nothing fixes them, so its Hidden Checks may fail a Replay for its names alone. Its case is still captured, and it records its Task Way, so that this can be weighed.

**The measures of the real run:**

| Measure | What the case records |
|---|---|
| Quality: Hidden Checks passed | How many Hidden Checks there are. In the real run all of them pass, since they were merged green: the count is what a Replay's count of passes is compared with |
| Quality: Referee Rounds | Every Referee Round the Task took, also those before its count was started anew |
| Quality: Review findings | The Milestone's count of Rounds of Review, and each Round's count of findings. Review reads the whole Milestone, so these are the Milestone's numbers, and the case says so |
| Speed | The time from brief to merge: from the start of the Task's first Assignment to the merge of the Milestone's pull request into the Batch Branch |
| Cost | Tokens, money and duration, one line for each agent the Team lead started for the Task: each Assignment and each Referee Round. They are copied from [the milestone evidence's cost lines](phases/delivery.md#evidence-writing) |
| The model of each agent | The Manager's, which the Team lead's brief gives, the Team lead's own, and that of each agent started for the Task, which its cost line gives |

Two rules for the measures:

- **A number the tool does not report is written "not reported", never estimated.** The reason: an estimate in a case would later be compared as if it had been measured.
- **Work on the whole Milestone is in no case's cost.** The Edge-case Tester, the Polisher and the Reviewer work on the whole Milestone and not on one Task, and so do the Manager and the Team lead, whose cost no case splits by Task. Each case points at the Milestone's pull request, whose evidence holds the cost lines of the agents that worked on the whole Milestone.

The Tunable Values of the factory are what the experiments will vary, such as the size of a Task against the model that works it. That is why each case records its Task Way and the model of each agent.

## Where a case lives

- **One file for each Task,** in the project's folder of Evaluation Cases, a folder in the project's repository. The file is named after the Task's entry in the project's backlog, and written on [the Evaluation Case Template](templates/evaluation-case-template.md).
- **Numbers and references only.** A reference is a path, a commit, a backlog entry, a pull request or the name of a test. The file never holds a transcript, the text of a brief or a report, code, a test's code, anything the software put out, a user's data or a secret. The reason: the file stays small enough to be read whole and checked, and nothing private can leak through it.
- **It is one of the batch's own files.** [Evaluation Case Recording](phases/delivery.md#evaluation-case-recording) writes it on the Milestone's branch. It reaches the Batch Branch with the Milestone, and the main branch with the Release.
- **Every commit a case names stays reachable,** because Milestones are merged keeping their commits, as [Pull Request Merge](phases/delivery.md#pull-request-merge) says.

**Whoever starts a Replay gives it the case's input and nothing else:** never the Hidden Checks, and never the code merged in the real run. It starts the Replay on the starting commit, which holds neither. The reason: the tests themselves are in the repository, so only what a Replay is given keeps them hidden from it. How a Replay is run is not designed yet, as [What is not decided yet](#what-is-not-decided-yet) says. This rule binds that design, whatever it becomes.

## Scenarios of a Behaviour Check

Every scenario of a [Behaviour Check](phases/delivery.md#behaviour-check) is a stored Evaluation Case too.

- **Why the scenario, and not the Task.** A Task that changes the Machinery has no tests, so it has no Hidden Checks, and it gets no case of its own. The scenario of each Machinery Improvement Order that its Repair Milestone carries out gets one instead.
- **The input** is the scenario's situation and brief, and the old side's commit.
- **What judges it** is the scenario's behaviour expected. A run never sees it, as the Behaviour Check already says. It takes the place the Hidden Checks have for a Task.
- **The measures** are the new side's commit, the runs on each side with their rulings, the count of attempts, and the cost and model of each run and each judge, copied from the evidence's cost lines. The two rules for the measures hold here too.
- **Which orders get one.** Each order whose Behaviour Check ran in the Repair Milestone, however it ended: proven, decided as Proven by Observation at the limit, or left for the next Pit Stop. The case is of the scenario as it was last written. An order that was marked as Proven by Observation when the Repair was planned has no scenario, and so no case.
- **The file** is in the same folder, named after the entry of the scenario's Machinery Improvement Order, and written on the Evaluation Case Template's form for a scenario. The scenario and its rulings are committed on the Repair Milestone's branch, as the Behaviour Check says. The case file points at them.
- **One file for each order.** When the same order's Behaviour Check runs again, in a later Repair Milestone or a later Pit Stop, the case is written anew in the same file. The file then holds the last check.

A Repair Milestone whose fix is code goes through the Milestone Flow, and its Tasks get cases as any Task does.

## The Evaluation Benchmark

Once the Evaluation Benchmark Start of Release Batches have been released since the Switch, about the Evaluation Benchmark Size of Evaluation Cases are picked as the Evaluation Benchmark: the fixed set that every change to the factory is replayed against, once [the experiment design](#what-is-not-decided-yet) says how.

- **It is fixed.** Once picked, it does not change. The reason: results can be compared only when they are measured on the same cases.
- **The cases not picked stay** in the project's folder of Evaluation Cases, for later use. Capture goes on after the pick.

## What is not decided yet

These questions are open. No role settles one alone.

- **How many Replays each setting needs.** A setting is one choice of Tunable Values and models. Agent runs vary, so one run cannot tell a real gain from noise, and every further run multiplies the cost.
- **Whether every tool the factory runs on reports token counts reliably.** This is checked before any cost number is relied on. Until then, a case's cost numbers are records, not evidence.
- **Who picks the Evaluation Benchmark and by what rule, and who runs a Replay, in which Step, and how.** These belong to the experiment design, which is not written yet. Until it is, no Step of the factory runs a Replay, and nothing in this file asks an agent to run one.
