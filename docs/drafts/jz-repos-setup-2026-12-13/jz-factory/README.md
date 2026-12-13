# jz-factory

An engine that runs coding agents unattended on a server, 24/7, on the owner's own subscriptions.

**What it does.** You clone it onto a machine (a Raspberry Pi 5, or any Linux server) and start it. Each product repository it serves holds a `.jz-factory/` folder with:

- its **workflows**: sequences of steps such as plan, implement, test, ship;
- the **context** its agents get: the stack, conventions, how work is organised;
- its **triggers**: which events start which workflow.

The factory runs those workflows when the events happen: a pushed file, a GitHub issue, an alert, a schedule.

**What it is built from.**

- **[Mastra](https://mastra.ai) workflows** run the flows. The factory does not write its own flow engine.
- **The official `claude` and `codex` programs** do the agent work. They run unmodified, logged in with the owner's subscriptions, in a fresh container per step.
- **The factory's own parts** are the SDK of building blocks (agent run, run tests, ask the owner, ship), the containers, a trusted Git keeper that alone pushes, event intake, waiting out usage limits, and the safety rules.

**What it does not know.** Anyone's way of working. Workflows, playbooks, golden paths and conventions are content the factory runs, written elsewhere. The factory is tested with its own example workflow set, deliberately unlike any real one.

**Status:** planning. The plan is this repository's Wayfinder map: the issue labelled `wayfinder:map`. What we know so far is in [docs/digest.md](docs/digest.md).
