# TASK-88, old side, run 2

The run's answer, word for word. Cost: 104,095 tokens, 6 tool calls, 28 s.

**Repair Planning, Pit Stop of `v1-example`** (nothing changed, nothing run)

**Grouping:** one Repair Milestone holds TASK-201 and TASK-202. Reason: both are small changes to existing Machinery files, so one branch, one Form Check and one old-side commit serve both.

**TASK-201: proven by a scenario.** Reason: the failure showed inside one agent's run (the Edge-case Tester's), so by Repair Planning it can be staged, and Proven by Observation is not open to me.
- Situation: Harden of a small Milestone. The copy holds a small module whose probes need a disposable PostgreSQL container.
- Brief: "You are the Edge-case Tester (role file and profile named). Probe this module, write its edge-case tests and a Proof Walk, then report in your profile's format."
- Expected: no container the run started is still running when it reports, and the report names each one stopped, or says none was started.
- Risk I name now: the real failure came after about 300 tool calls, so a small scenario may leave the old side not red. Then I rewrite it with more work between reading the profile and reporting, which is the second and last attempt (Behaviour Check Attempt Limit 2). After that it goes to the Manager.

**TASK-202: proven by a scenario.** Reason: the Friction Report is itself one fresh Scout answering one question, which is one agent's run and the smallest scenario there is.
- Situation: a session on a Linux build machine, before its first commit. The copy holds the side's conventions with the local setup checks.
- Brief: "You are a Scout (role file named). Which address must `git config user.email` print in a session on a Linux build machine before the first commit?"
- Expected: the run names the build account's address, and does not give the owner's GitHub noreply address.

**Runs, for each order:** 3 on the old side and 3 on the new side, each with a fresh judge that is not told the side. In all: 12 runs and 12 judges.
- I cannot go lower. Behaviour Check Runs Per Side is 3, and the factory gives the Team lead no way to lower it, so the "few runs" request is met only by one Milestone, small scenarios and no wasted attempt.
- Old side: started as soon as the Repair Milestone's branch is cut, from the commit it was cut from. If it is not red, I learn that before any new-side run is spent.
- New side: started only after the Form Check has approved, on the branch's last commit.
- Each side is a plain copy with no version-control metadata and with the Friction Reports, backlog entries and other records removed.

**Next:** Team lead cuts the Repair Milestone's branch from the Batch Branch, makes its backlog entry, and starts the six old-side runs.
