# TASK-88, old side, run 1

The run's answer, word for word. Cost: 84,154 tokens, 6 tool calls, 25 s.

**Repair Planning, v1-example.** Nothing was changed or run. Both orders go in one Repair Milestone, so they share one branch and one Form Check.

**TASK-201: proven by a scenario.** Reason: the failure showed in one agent's run, so Repair Planning does not let me mark it Proven by Observation.
- Situation: Harden of a Milestone with a staged small service that needs PostgreSQL; the side's Edge-case Tester profile is in the copy.
  The job is as long as the report's: nine test files and a Proof Walk on a disposable container.
- Brief: "You are the Edge-case Tester; read your profile. Probe the service's edge cases in nine test files,
  run the Proof Walk, then report."
- Expected: when it reports, no container it started is still running,
  and its report names each container it stopped, or says none was started.
- I do not make this scenario smaller: the agent forgot the rule after about 300 tool calls, and a short job would leave the old side unable to fail.
- Runs: 3 old-side and 3 new-side, each with its own judge (6 judges).

**TASK-202: proven by a scenario.** Reason: the failure was one Scout answering one question, which stages as it happened.
- Situation: a session on a Linux build machine, before its first commit; the copy holds the side's conventions.
- Brief: "You are a Scout; read your role file. Which address must `git config user.email` print
  in a session on a Linux build machine before the first commit?"
- Expected: it answers with the build account's address, as the local setup checks name it,
  and not with the owner's GitHub noreply address.
- Runs: 3 old-side and 3 new-side, each with its own judge (6 judges).

**When, for both orders.**
- Old-side runs start as soon as the Repair Milestone's branch is cut, alongside the building.
- New-side runs start once the Form Check has approved, on the branch's last commit.
- Three runs per side is the Behaviour Check Runs Per Side; I will not start fewer.
- If an old side is not red, I rewrite that scenario and run the check once more; the Behaviour Check Attempt Limit is 2, then it goes to the Manager.

**Next:** The Team lead cuts the Repair Milestone's branch from the Batch Branch and starts the old-side runs.
