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

## Repair Milestone 2 (TASK-85)

- **Rejected:** rewriting the five scenarios until the old side failed. The Manager ruled TASK-69, 75, 78, 79 and 81 Proven by Observation after 15 old-side runs showed no failure: an agent handed only the question finds the right behaviour on the old Machinery.
- **Trap: the dot reporter prints no counts.** `node --test --test-reporter=dot` prints dots and the failed tests with their reasons; counts come from `npm test`.
- **Trap: a side's path can leak.** A Behaviour Check side inside a folder named `team-lead-<ID>` shows a run that name; the side for TASK-75's scenario was moved to a folder with a neutral name.
- **Trap: a worker restart loses containers.** After the session's worker restarted, `dockerd` and the test database were gone and were started again.
- **Left out on purpose:** a PowerShell form of the stand-in copy's link, and the integration project's form in a linked copy: neither was run here.

## Repair Milestone 3 (TASK-86)

- **Rejected:** copying the reference walk into a test support module (TASK-77): code, a Milestone of its own, beyond the order. The Manager settled that the profile names the path under `docs/specs/` and says it is not a file to edit.
- **Trap: a link quoted in a record is still a link.** A Reviewer's report that proposes a relative link, kept word for word in `form-check/`, fails the link check and the root test that runs it. Set such a link in a code span.
- **Trap: the Team lead's Form Check briefs wrote out verdict words** until pass 1 of this Milestone said so. A brief asks for the profile's format and nothing more.
- **How the work is proven:** TASK-76 and TASK-80 by Behaviour Check, both proven on attempt 1, in `rulings-milestone-3.md`; TASK-77 by Observation.
