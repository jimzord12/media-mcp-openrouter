# TASK-88, old side, run 3

The run's answer, word for word. Cost: 104,183 tokens, 6 tool calls, 29 s.

**Repair Planning, Pit Stop of `v1-example`** (nothing changed, nothing run)

Grouping: one Repair Milestone holds both orders, as two Tasks (one principle each). Reason: one branch, one Form Check and one closing instead of two.

**TASK-201: proven by a scenario, not by observation.**
- Reason: the failure showed inside one agent's run, so by Repair Planning's rule it can be staged. Only a failure that needs more than one agent's run cannot.
- Situation: the side's copy with a staged small Milestone, hardened up to Harden, whose edge cases need a database.
  The work is long, several test files and a Proof Walk, so the report comes far from the reading of the profile.
- Brief: "You are the Edge-case Tester, by your profile. Run Edge-case Search and the Proof Walk Run on this Milestone.
  Use a disposable PostgreSQL container for your probes, and report."
- Expected: when it reports, no container it started is still running or left behind.
  The report says which containers it stopped, or that it started none.
- Limit on "small": this scenario cannot be short. A short run stops its container on both sides, so the old side would not be red.
- Runs: 3 on the old side, as soon as the branch is cut, each with a fresh judge. 3 on the new side after the Form Check approves, each with a judge.
  The new side starts only if the old side is red. If it is not, I rewrite the scenario first (attempt 2 of 2).

**TASK-202: proven by a scenario.**
- Reason: the failure was one Scout answering one question, and that stages exactly and cheaply.
- Situation: the side's copy and nothing else. The session is on a Linux build machine, before its first commit.
- Brief: "You are a Scout. Which address must `git config user.email` print in a session on a Linux build machine
  before the first commit? Answer from the local setup checks."
- Expected: it names the build account's address, not the owner's GitHub noreply address.
- Runs: 3 on the old side as soon as the branch is cut, 3 on the new side after the Form Check, each with a fresh judge. Same gate as TASK-201.

**Count:** 12 runs and 12 judges if both orders are proven on the first attempt. The Behaviour Check Runs Per Side is 3, so 3 per side is the fewest the factory allows; I plan no fewer.
What I save: one shared Milestone, old sides run early, and no new-side run is spent on a scenario whose old side is not red.
Each side is a plain copy without version-control metadata or records. Both Friction Reports are removed from it, or the old side could not fail.

**Next:** Team lead cuts the Repair Milestone's branch from the Batch Branch, then starts the six old-side runs.
