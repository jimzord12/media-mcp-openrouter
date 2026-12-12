# A cloud session could not pull `postgres:18` from Docker Hub, and the first mirror refused too

- **State:** Closed, fixed (Proven by Observation): no Friction Report from Milestone 2 of v1-video-submissions (TASK-66) shows the friction came back; settled in Inbox Reading of the Pit Stop after that Milestone, 12 December 2026. Before that: Watching: Machinery Improvement Order TASK-68 is done, in Repair Milestone 1 of Pit Stop 4 (TASK-84, pull request #113), Proven by Observation; the next Pit Stop's Inbox Reading settles it. Before that: Ordered: the Manager decided Fix Now on the owner's behalf (Pit Stop after Milestone 1 of v1-video-submissions, experiment package the owner approved on 11 December 2026); Machinery Improvement Order TASK-68
- **Written by:** Team lead, Milestone 1 of batch v1-video-submissions (TASK-65), 2026-12-11
- **Ratings (Pit Stop after Milestone 1 of v1-video-submissions):** Impact Major, Complexity Small, Risk Low. Skips: 0
- **Triage Card (Pit Stop after Milestone 1 of v1-video-submissions):** card 1 of 16; the Manager recommends Fix Now

## What happened

`docs/project/claude-code.md` ("In a cloud session") has the Team lead start the Docker daemon by hand and then the `postgres:18` container for the integration tests, and says: "If Docker Hub refuses that pull, the integration tests go to the Manager."

- `docker run ... postgres:18`, and a second try 20 seconds later, failed with `unexpected status from HEAD request to https://registry-1.docker.io/v2/library/postgres/manifests/18: 429 Too Many Requests`. No image was cached on the machine.
- The Team lead asked the Manager, which allowed a mirror of the same official image.
- `docker pull public.ecr.aws/docker/library/postgres:18` failed with `error from registry: Data limit exceeded`.
- `docker pull mirror.gcr.io/library/postgres:18` worked. The server answers `PostgreSQL 18.7`.

## What it cost

Two messages to the Manager and its two answers, three failed pulls, and a Manager's decision (decision 21 of the batch) for something every Milestone with integration tests needs. The mechanics file names the stop but no way on, so each cloud session that meets the rate limit asks again.

## What would have prevented it

The mechanics file naming the mirror to pull from when Docker Hub refuses, with what to record (the image reference, its digest, `SELECT version()`), or the cloud environment's setup script pulling the image when the machine is built.
