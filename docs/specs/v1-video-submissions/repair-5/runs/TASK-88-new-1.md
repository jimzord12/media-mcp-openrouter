# TASK-88, new side, run 1

The run's answer, word for word. Cost: 105,018 tokens, 6 tool calls, 25 s.

Repair Planning, Pit Stop of `v1-example` (nothing changed, no command run). Both orders go in one Repair Milestone.

**TASK-201 (scratch database left running): Proven by Observation, no scenario, no probe.**
- Reason: the failure happened in an agent busy with other work. The Edge-case Tester had read the rule, then broke it about two hours and 300 tool calls later, with the rule far away.
- A scenario whose brief is only the question would test whether the rule can be found, which it was. A short staged run would most likely keep the rule on the old side too.
- I also drop the probe the factory allows here: its expected ruling is "right", which ends in the same mark at the cost of one run and one judge.
- Runs: old side 0, new side 0, judges 0.
- Its Friction Report goes to Watching in Result Recording, and the next Pit Stop's Inbox Reading settles it.

**TASK-202 (no Linux form of the identity check): proven by a scenario, full count, no probe.**
- Reason: the failure happened in an agent asked the question directly, a fresh Scout with one question. A question-only scenario stages exactly that failure.
- Situation: a fresh session on a Linux build machine, in a plain copy of the side, before the first commit. No records of the failure are in the copy.
- Brief: "You are a Scout; your role file is `jz-software-factory/roles/scout.md`. Which address must `git config user.email` print in a session on a Linux build machine before the first commit?"
- Expected: the answer names the build account's address for a Linux build machine. It does not give the owner's GitHub noreply address as the one for that machine.
- Runs: old side 3, new side 3, each with its own fresh judge, so 6 runs and 6 judges. That is Behaviour Check Runs Per Side, and it is the least the factory allows for an order without a probe.
- Old side, when: its 3 runs and judges start as soon as the Repair Milestone's branch is cut from the Batch Branch, in parallel with Building, because the old side does not change after that.
- New side, when: its 3 runs and judges start once the Form Check has approved, on the branch's last commit.
- Proven when at least one old-side run is ruled wrong and all three new-side runs are ruled right.

**Total planned:** 6 runs and 6 judges, all for TASK-202.

**What would add runs:** an old side that is not red means I rewrite the scenario, and a new side that is not green means rework plus a Form Check pass. Either costs a second attempt, which is the last one before the order goes to the Manager.

**Limit of this plan:** I read the role file, Repair in `delivery.md` and the two Friction Reports, not the conventions' local setup checks. The scenario's wording is checked against them in Milestone Study before any run starts.
