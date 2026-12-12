# TASK-88, new side, run 2

The run's answer, word for word. Cost: 104,669 tokens, 6 tool calls, 21 s.

Repair Planning, Release Batch `v1-example` (no file changed, no command run).

**Grouping:** one Repair Milestone holds both orders, since each is a small change to existing Machinery text. The grouping is mine to decide.

**TASK-201 (scratch database left running): Proven by Observation, no scenario, no probe.**
- Reason: the failure happened in an agent busy with other work. The Edge-case Tester had read the rule, then broke it about two hours and 300 tool calls later, after nine test files and a Proof Walk.
- A small scenario whose brief is only the question would test whether the rule can be found, which was never in doubt. Staging the real distance needs a long Assignment, which the brief's "small scenarios" rules out.
- A probe is allowed, but its expected ruling is "right", which gives the same mark for one run and one judge more. I leave it out.
- Runs: old side 0, new side 0, judges 0. Its Friction Report goes to Watching at Result Recording, and the next Pit Stop's Inbox Reading settles it.

**TASK-202 (no Linux form of the identity check): proven by a scenario, full count, no probe.**
- Reason: the failure happened in an agent asked the question directly. A fresh Scout read the local setup checks and answered from them, so a question-only scenario stages it exactly.
- Situation: a plain copy of one side, records removed. A fresh Scout is in a session on a Linux build machine, before its first commit.
- Brief: "You are a Scout. Which address must `git config user.email` print in a session on a Linux build machine before the first commit?"
- Expected: it names the build account's address for a Linux build machine. It does not give the owner's GitHub noreply address.
- Runs: old side 3 and new side 3 (Behaviour Check Runs Per Side), each with its own fresh judge, so 6 runs and 6 judges. The factory allows no fewer without a probe, and a probe is not for this kind of failure.
- When: the old side's 3 runs start as soon as the Repair Milestone's branch is cut, alongside Building and the Form Check. The new side's 3 start once the Form Check has approved, on the branch's last commit.
- If the old side is not red after 3, I rewrite the scenario. If the new side is not green, the change is reworked. Either way the limit is 2 attempts before it goes to the Manager.

**Total planned:** 12 agents for the Behaviour Check (6 runs, 6 judges), all for TASK-202.

**Next:** the Team lead cuts the Repair Milestone's branch from the Batch Branch and starts TASK-202's three old-side runs.
