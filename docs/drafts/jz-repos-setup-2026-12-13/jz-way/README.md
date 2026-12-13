# jz-way

The owner's way of working with coding agents, written so that both a person in Claude Code and the factory (`jz-factory`) can run it.

| Part | What it is | Example |
|---|---|---|
| **Playbooks** | How to do one thing well; mostly skills taken from popular public collections, pinned | Implement a task test-first |
| **Workflows** | A sequence of playbooks for one kind of work | Feature: plan → implement → test → ship |
| **Golden paths** | The stack, infrastructure and opinions the public skills lack, plugged in without coupling | Next.js, GitHub flow, a protected `main`, feature flags, versioning and changelog on every ship |
| **Conventions** | How a product organises its code and its work | Where specs and tasks live |

**Its relation to the factory.** This repository may read jz-factory's contract (how a workflow is written, and the SDK's building blocks) so that its workflows run well there. It never changes the factory, and the factory never knows this repository. What it produces must also make sense without the factory.

**Status:** planning. The plan is this repository's Wayfinder map: the issue labelled `wayfinder:map`. What we know so far is in [docs/digest.md](docs/digest.md).
