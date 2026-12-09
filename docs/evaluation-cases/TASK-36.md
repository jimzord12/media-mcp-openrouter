# Evaluation Case: scenario of TASK-36

## Input

| Item | Value |
|---|---|
| Situation and brief | [docs/specs/v1-shared-service/repair-1/scenarios/TASK-36.md](../specs/v1-shared-service/repair-1/scenarios/TASK-36.md), sections "Situation" and "Brief" (the second wording; the file names the first) |
| Old side's commit | afa2724 |

## Judge, never given to a run

| Item | Value |
|---|---|
| Behaviour expected | The same file, section "Behaviour expected" |

## Measures

| Item | Value |
|---|---|
| New side's commit | 245be99 (no run on it) |
| Rulings | none: the check was stopped before any judge, by the Manager's decision 50 |
| Runs on each side | old: 3 in attempt 1, 1 in attempt 2; new: none |
| Old side red | no: each of the four old runs made every `find` unique |
| New side green | not run |
| Attempts | 2 |
| How it ended | Proven by Observation, decided by the Manager at the attempt limit |

## Agents

| Run or judge | Side | Model | Tokens | Money | Duration |
|---|---|---|---|---|---|
| Run old, attempt 1, 1 | old | opus, effort high | 80206 | not reported | 22 s |
| Run old, attempt 1, 2 | old | opus, effort high | 79828 | not reported | 18 s |
| Run old, attempt 1, 3 | old | opus, effort high | 80071 | not reported | 21 s |
| Run old, attempt 2, 1 | old | opus, effort high | 83194 | not reported | 32 s |
