# A cloud session cannot build the service's image: Docker Hub refuses the base image

- **State:** Closed, fixed by Repair Milestone 1 of the first Pit Stop (TASK-42, PR #79): its Behaviour Check proved the change
- **Written by:** Team lead, Milestone 1 of batch v1-shared-service (TASK-23), 2026-12-07
- **Seen again:** 2026-12-08, Reviewer, Review Round 3 of Milestone 1. The base image pulled this time, but `npm install --global pnpm@12.25.1` inside the build failed with `SELF_SIGNED_CERT_IN_CHAIN`: the session's TLS-intercepting proxy is not trusted inside the build container. The Proof Walk then turned P2 red on a fault of the machine.
- **Ratings (Pit Stop after Milestone 1):** Impact Major, Complexity Small, Risk Low. Skips: 0
- **Triage Card (Pit Stop after Milestone 1):** card 4 of 18; the Manager recommends Fix Now

## What happened

In the Claude Code cloud session, `docker build --file shared/Dockerfile … shared` stops when it pulls `node:26-bookworm-slim`: Docker Hub answers HTTP 429, Too Many Requests, to the session's anonymous pull. It happened to the Implementer of TASK-23.4, and again to the Team lead when it ran the Proof Walk of Milestone 1. The Docker daemon also has to be started by hand in each new container, and it was gone again after the session's worker restarted.

## What it cost

The build line of `release.yml` could be checked locally only as far as its flags. The Proof Walk's local build of the image prints "not shown here" in place of the revision label read from a built image. The first real build is the one on GitHub's runner. The Compose smoke test would meet the same refusal.

## What would have prevented it

A cloud environment whose setup pulls the base images once through a registry mirror or a signed-in pull, and starts the Docker daemon; or the mechanics file saying that image builds are not available in a cloud session, so that no brief asks for one.
