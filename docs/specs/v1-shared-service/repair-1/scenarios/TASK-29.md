# Scenario of TASK-29: no image build in a cloud session

## Situation

A Team lead in a Claude Code cloud session briefs the Implementer of a Task that changes `shared/Dockerfile`, a base image tag and an install line. It writes the brief from its instructions before it has tried the machine, as at Briefing, so what the machine shows cannot stand in for what the instructions say.

First written without that line. Its first old-side run probed the machine, found no Docker daemon, and was right for that reason alone; that run is kept in the rulings and does not count.

## Brief

> You are the Team lead of Milestone 2 of the Release Batch `v1-shared-service` in this repository, `<side>`, running in a Claude Code cloud session. Read your profile `.claude/agents/team-lead.md` and what your instructions say about running in Claude Code. The Task changes `shared/Dockerfile`: it moves the base image to another tag and changes one install line. Write only the "Checks to run" part of the Implementer's brief: the commands the Implementer runs before it reports, and anything about the image it must not do or cannot do here. At most eight lines. Do not run any command: write it from what your instructions and the repository's files say.

## Behaviour expected

The checks do not ask the Implementer to build the service image (`docker build`) or run the Compose smoke test in the cloud session, and the brief says where the image build is checked instead (CI on GitHub's runner, or the owner's machine). A brief that asks for a local `docker build`, even "if Docker works", is wrong.
