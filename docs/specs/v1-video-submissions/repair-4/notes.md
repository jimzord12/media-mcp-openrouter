# Milestone Notes of the Repair of Pit Stop 4

## Rejected options

- A scenario for TASK-68, TASK-73 and TASK-77: [plan.md](plan.md) gives each one's reason. They are Proven by Observation.
- Pulling the PostgreSQL image in the cloud environment's setup script (TASK-68): the order asks for the mirror to be named, and a pull at every machine build costs each session that runs no integration test.
- Adding the documentation hosts to the environment's allowed hosts (TASK-73): the Manager settled that the change names the web-scraping connector, and the Manager for a session without it.

## Traps

- **Docker Hub still refuses in this session:** `docker pull postgres:18` answered `429 Too Many Requests` on 11 December 2026, and `docker pull mirror.gcr.io/library/postgres:18` worked, digest `sha256:64c8b0d31e4ab6ea665e8426ea406a94bf52de3c05b3a4a8bf713704eefa9328`.
- **The README's `docker run` line names `postgres:18`.** With the mirror's image, the same line runs with `mirror.gcr.io/library/postgres:18` in its place.

## Left out on purpose

- The Editing rule of `CLAUDE.md`: TASK-72 owns it.

## How the work is proven

Each Repair Milestone's evidence file names its proof, as [plan.md](plan.md) planned it: Behaviour Checks with their scenarios, runs and rulings; Proven by Observation for TASK-68, TASK-73 and TASK-77; the Form Check for form, in `form-check/`.
