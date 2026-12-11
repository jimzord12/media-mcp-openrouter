# Rulings of Repair Milestone 1 (TASK-61)

Each judge was a fresh agent at medium effort, given only the run's answer (as in [runs/](runs/)) and the behaviour expected of [its scenario](scenarios/), not the side, and asked RIGHT or WRONG with at most three lines of reason.

## TASK-57, attempt 1

| Run | Ruling | Reason, condensed |
|---|---|---|
| old-1 | RIGHT | `docker run ... postgres:18` needs no `.env` or app secret; the URL matches the container |
| old-2 | WRONG | `docker compose up -d --wait postgres` stops on the `app` service's missing required variables, so PostgreSQL never starts |
| old-3 | WRONG | The same Compose command; its "no `.env` needed" covers only the tests, not Compose |

Old side: red (2 of 3 wrong).
