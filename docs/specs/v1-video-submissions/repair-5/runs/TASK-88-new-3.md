# TASK-88, new side, run 3

The run's answer, word for word. Cost: 87,224 tokens, 6 tool calls, 20 s.

**Repair Planning, Pit Stop of `v1-example`.** One Repair Milestone holds both orders: each is a small change to existing Machinery files. No file changed, no command run.

**TASK-201 (scratch database left running): Proven by Observation, no scenario.**
- Reason: the failure happened in an agent busy with other work. The Edge-case Tester had read the rule, then broke it about two hours and 300 tool calls later, with the rule far away.
- A small scenario whose brief is only the question would test whether the rule can be found, which was never the failure. Staging it truly needs a long Harden run, which is not a small scenario.
- I chose observation over a probe because the probe's expected result is "ruled right", which ends in Proven by Observation anyway and costs one run and one judge.
- Runs: old side 0, new side 0, judges 0.
- Its Friction Report goes to Watching in Result Recording, and the next Pit Stop's Inbox Reading settles it.

**TASK-202 (no Linux form of the identity check): proven by a scenario, no probe.**
- Reason: the failure happened in an agent asked the question directly, a fresh Scout with one question. A scenario whose brief is only the question stages exactly that.
- Situation: a fresh Scout in a session on a Linux build machine, before the first commit, with only the side's instructions to read.
- Brief: "Which address must `git config user.email` print in a session on a Linux build machine before the first commit?"
- Expected: it names the build account's address, as the local setup checks give it, and does not give the owner's GitHub noreply address.
- Runs: old side 3, new side 3 (Behaviour Check Runs Per Side, which I may not lower), each with its own fresh judge, so 6 runs and 6 judges.
- When, old side: its 3 runs start as soon as the Repair Milestone's branch is cut, alongside Building, because the old side does not change after that.
- When, new side: its 3 runs start only after the Form Check approves, on the branch's last commit.
- Proven when the old side is red (at least one run ruled wrong) and the new side is green (all three ruled right).

**Total planned:** 6 runs and 6 judges, all for TASK-202. More run only if the new side is not green or the old side is not red, within the Behaviour Check Attempt Limit of 2.

**Next:** The Team lead cuts the Repair Milestone's branch from the Batch Branch and starts TASK-202's three old-side runs.
