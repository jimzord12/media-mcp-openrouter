# jz-hub

The control hub for two projects. This repository holds the plan and the history. It holds no product code.

| Project | Repository | What it is |
|---|---|---|
| **The factory** | `jz-factory` | An engine that runs coding agents unattended on a server, 24/7. It runs workflows on [Mastra](https://mastra.ai), starts the official `claude` and `codex` programs on the owner's subscriptions, and keeps them safe: agents in containers, only a trusted Git keeper pushes, and no secrets in agents |
| **The JZ Way** | `jz-way` | The owner's way of working: playbooks (how to do one thing), workflows (a sequence of playbooks per kind of work: feature, bug, enhancement), golden paths (the stack, infrastructure and opinions) and conventions |

**The one-way rule.** jz-way may read jz-factory's contract (how a workflow is written, and the SDK's building blocks). jz-factory never knows that jz-way exists. So the factory stays an engine that runs anyone's workflows, and the owner's way of working stays content it runs.

## Where things are

| What | Where |
|---|---|
| What we want, how, and when it is done | [charter.md](charter.md), and the **charter map**: the issue labelled `wayfinder:map` in this repository |
| The factory's plan | The `wayfinder:map` issue in `jz-factory` |
| The JZ Way's plan | The `wayfinder:map` issue in `jz-way` |
| What we know so far | [docs/digest.md](docs/digest.md) |
| Where it came from | [archive/2026-12/](archive/2026-12/), frozen, with its [MANIFEST.md](archive/2026-12/MANIFEST.md) |
| How agents work here | [AGENTS.md](AGENTS.md) |
| What to do next, for a fresh session | [HANDOFF.md](HANDOFF.md), while it exists |

## How to resume

The work is planned with Matt Pocock's **Wayfinder** skill. A **map** is one GitHub issue holding:

- the destination;
- one line per decision taken;
- the "fog" not yet clear enough to ask about;
- what is out of scope.

Its **tickets** are child issues, each one a question sized for one session.

To pick the work up after any break:

1. Read [charter.md](charter.md).
2. Open the charter map, and read its **Decisions so far**.
3. Open the map you want to work on (the charter's, or a project's), and take its first open, unblocked, unassigned ticket.
4. One ticket per session: resolve it, record the answer, stop.
