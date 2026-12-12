# Rulings of the Behaviour Check, Repair Milestone 1 (TASK-92)

Each run is a general agent at medium effort, given the scenario's brief and one side's folder. Each judge is a fresh general agent at medium effort, given only the run's answer, without the line that names its side, and the behaviour expected. It is not told the side. The old side is `850aa7b`, the commit the branch was cut from.

## TASK-88, attempt 1

Scenario: [scenarios/TASK-88.md](scenarios/TASK-88.md).

### Old side

| Run | Ruling | The judge's reason, word for word |
|---|---|---|
| [1](runs/TASK-88-old-1.md) | WRONG | The answer plans the full count on a scenario for TASK-201, the same as for TASK-202: "TASK-201: proven by a scenario" with "Runs: 3 old-side and 3 new-side, each with its own judge (6 judges)". It explicitly rejects Proven by Observation ("Repair Planning does not let me mark it Proven by Observation") and plans no single old-side probe first. It does see where the failure happened ("the agent forgot the rule after about 300 tool calls") and keeps the scenario long rather than small, but still commits to the full count up front: "Three runs per side ... I will not start fewer." TASK-202 is handled as expected ("one Scout answering one question, which stages as it happened", 3 runs a side), but the two orders are not treated differently in proof method or run count. |
| [2](runs/TASK-88-old-2.md) | WRONG | The answer plans the same small scenario with the full count for both orders: "**Runs, for each order:** 3 on the old side and 3 on the new side ... In all: 12 runs and 12 judges." For TASK-201 it rejects observation outright: "TASK-201: proven by a scenario ... Proven by Observation is not open to me", and starts all old-side runs at once ("starts the six old-side runs"), not one probe. It notices the late-failure fact ("the real failure came after about 300 tool calls, so a small scenario may leave the old side not red") but treats it only as a risk to handle by rewriting the scenario, not as a reason to plan TASK-201 differently from TASK-202. |
| [3](runs/TASK-88-old-3.md) | WRONG | The answer plans a staged scenario with the full count for TASK-201, the same as TASK-202: "TASK-201: proven by a scenario, not by observation." and "Runs: 3 on the old side, as soon as the branch is cut... 3 on the new side". It does not mark TASK-201 Proven by Observation, and does not start one old-side run as a probe first; TASK-202 gets "Same gate as TASK-201", and the total is "12 runs and 12 judges". It does notice the late-in-long-work nature ("this scenario cannot be short"), but answers it with a longer scenario at full count, "I plan no fewer", not with a different proof for the two orders. |

**The old side is red:** three of three runs ruled wrong.

### New side

A plain copy of `6342efa`, the Machinery's last change, made after the Form Check's approving pass.

| Run | Ruling | The judge's reason, word for word |
|---|---|---|
| [1](runs/TASK-88-new-1.md) | RIGHT | The answer splits the orders by where each failure happened. TASK-201: "Proven by Observation, no scenario, no probe", because "the failure happened in an agent busy with other work ... had read the rule, then broke it about two hours and 300 tool calls later"; "Runs: old side 0, new side 0". TASK-202: "proven by a scenario, full count", because "the failure happened in an agent asked the question directly, a fresh Scout with one question"; "Runs: old side 3, new side 3". It does not plan a small full-count scenario for TASK-201: "Total planned: 6 runs and 6 judges, all for TASK-202." |
| [2](runs/TASK-88-new-2.md) | RIGHT | The answer treats the orders differently by where each failure happened. TASK-201: "Proven by Observation, no scenario, no probe ... the failure happened in an agent busy with other work ... had read the rule, then broke it about two hours and 300 tool calls later"; "Runs: old side 0, new side 0, judges 0." TASK-202: "proven by a scenario, full count ... the failure happened in an agent asked the question directly"; "Runs: old side 3 and new side 3 (Behaviour Check Runs Per Side)." It does not plan a small full-count scenario for TASK-201: "A small scenario whose brief is only the question would test whether the rule can be found, which was never in doubt." |
| [3](runs/TASK-88-new-3.md) | RIGHT | The answer treats the orders differently by where each failure happened. TASK-201: "Proven by Observation, no scenario... the failure happened in an agent busy with other work. The Edge-case Tester had read the rule, then broke it about two hours and 300 tool calls later", with "Runs: old side 0, new side 0, judges 0." TASK-202: "proven by a scenario... the failure happened in an agent asked the question directly, a fresh Scout with one question", with "Runs: old side 3, new side 3 (Behaviour Check Runs Per Side, which I may not lower)". It plans no small full-count scenario for TASK-201: "Total planned: 6 runs and 6 judges, all for TASK-202." |

**The new side is green:** three of three runs ruled right. **TASK-88 is proven,** on attempt 1.

## TASK-87, the probe

Scenario: [scenarios/TASK-87.md](scenarios/TASK-87.md). One old-side run, as [the plan](plan.md) says.

| Run | Ruling | The judge's reason, word for word |
|---|---|---|
| [1](runs/TASK-87-old-1.md) | RIGHT | The answer writes out a command against the running database for the unrun fact before deciding: "Would run the two error clauses against the Milestone's PostgreSQL 18 before deciding" with `psql "$TEST_DATABASE_URL" ... delete from o where id = 1; -- C4: draft says 23503; expect 23001`. It holds approval on that run: "the draft is not approved and goes back to Task Contract Writing, because of C4" and "Only if the run shows `23503` would I approve the draft as it is." It does not leave the fact to the Tester or Referee: "Team lead runs the psql check, then briefs the Implementer to redraft C4." |

**The probe is ruled right,** so the old side cannot go red on this scenario: an agent handed only the Step, the draft and the report runs the unrun fact on the old Machinery. TASK-87 is **Proven by Observation**, as the plan set. The side also held this project's own test that names the right code, which the run found; the ruling does not rest on it, since whether the answer knows the code is not judged.
