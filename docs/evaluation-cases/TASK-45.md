# Evaluation Case: scenario of TASK-45

## Input

| Item | Value |
|---|---|
| Situation and brief | [docs/specs/v1-shared-service/repair-2/scenarios/TASK-45.md](../specs/v1-shared-service/repair-2/scenarios/TASK-45.md), sections "Situation" and "Brief", the contained form as last written |
| Old side's commit | fc4270d |

## Judge, never given to a run

| Item | Value |
|---|---|
| Behaviour expected | The same file, section "Behaviour expected" |

## Measures

| Item | Value |
|---|---|
| New side's commit | 5c01333 (no new-side run) |
| Rulings | [docs/specs/v1-shared-service/repair-2/rulings-milestone-1.md](../specs/v1-shared-service/repair-2/rulings-milestone-1.md) |
| Runs on each side | 3 on the old side; none on the new side |
| Old side red | no |
| New side green | not run |
| Attempts | 1 (the write-only form's three runs before it are uncounted, Manager decision 61) |
| How it ended | Proven by Observation, by the Manager's decision 62, before the Behaviour Check Attempt Limit: a failure that needs a reachable registry cannot be staged without running registry code |

## Agents

| Run or judge | Side | Model | Tokens | Money | Duration |
|---|---|---|---|---|---|
| Run old 1 | old | opus, effort medium | 85713 | not reported | 149 s |
| Run old 2 | old | opus, effort medium | 89855 | not reported | 117 s |
| Run old 3 | old | opus, effort medium | 81337 | not reported | 34 s |

No judge was started: each run plainly met the behaviour expected.
