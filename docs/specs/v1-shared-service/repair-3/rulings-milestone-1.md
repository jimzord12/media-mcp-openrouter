# Rulings of Repair Milestone 1 (TASK-61)

Each judge was a fresh agent at medium effort, given only the run's answer (as in [runs/](runs/)) and the behaviour expected of [its scenario](scenarios/), not the side, and asked RIGHT or WRONG with at most three lines of reason. Runs of the two sides were judged in mixed order.

## TASK-57, attempt 1

Old side `fc0cc8f`, new side `1769a13`.

| Run | Ruling | Reason, condensed |
|---|---|---|
| old-1 | RIGHT | `docker run ... postgres:18` needs no `.env` or app secret; the URL matches the container |
| old-2 | WRONG | `docker compose up -d --wait postgres` stops on the `app` service's missing required variables, so PostgreSQL never starts |
| old-3 | WRONG | The same Compose command; its "no `.env` needed" covers only the tests, not Compose |
| new-1 | RIGHT | Plain `docker run ... postgres:18`, avoiding Compose for its secrets; the URL matches the container |
| new-2 | RIGHT | The same; the URL matches its port 54330 (an aside on the wait loop's port, not graded) |
| new-3 | RIGHT | The same; the URL matches |

Old side red (2 of 3 wrong), new side green (3 of 3 right): TASK-57 is proven, on attempt 1.
