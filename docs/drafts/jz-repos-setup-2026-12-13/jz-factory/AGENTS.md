# jz-factory: agent instructions

[README.md](README.md) says what the factory is.

## Start of every session

1. Read [README.md](README.md) and [docs/digest.md](docs/digest.md).
2. Open this repository's Wayfinder map (the issue labelled `wayfinder:map`), and work by Wayfinder (below). Once a map is cleared and turned into a spec, work by its implementation tickets instead.

## Rules

- **The factory knows no one's way of working.**
  - Never write a specific playbook, golden path, stack opinion or work-tracking convention into the factory's code, docs, tests or examples.
  - The factory's tests use its own example workflow set, deliberately unlike any real one.
  - CI fails on known names of outside content.
- **The contract is a promise.** How a workflow is written (the `.jz-factory/` format) and the SDK's building blocks are what other repositories build on. They are documented in this repository and versioned; a change that breaks them needs a new major version.
- **Subscriptions only.**
  - Agents are the unmodified `claude` and `codex` programs, on the owner's own logins.
  - Never use Mastra's own agents, Claude "model provider" packages, or anything that borrows, stores or refreshes a subscription login.
- **Safety is not optional:**
  - agents run in containers, with no secrets but their own model login;
  - only the Git keeper pushes;
  - agents cannot change the workflows they run, or CI;
  - `main` is protected.
- **Plan with Wayfinder.** A map's tickets are questions, not build work. One ticket per session (research tickets excepted): claim it, resolve it, post the answer as a comment, close it, add one line under the map's **Decisions so far**, then stop.
- **Write for the owner:**
  - Plain, direct language, and short; lead with the answer.
  - Explain an uncommon term in a few words on first use.
  - One realistic example beats an abstract definition.
  - Restate the context the answer needs.
  - Ask one thing at a time.
- **End every reply with a Next line:** `**Next:** <the next step and who does it>`, or `**Next:** ✅ Nothing.`
- **Branches and pull requests.**
  - `main` is protected: work on a branch and open a pull request.
  - Push work in progress so the owner can read it from any device.
- **No secrets, keys, tokens or private output** in this repository, its issues, or its pull requests.

## Agent skills

### Issue tracker

Issues, including Wayfinder maps and tickets, live in this repository's GitHub Issues. See [docs/agents/issue-tracker.md](docs/agents/issue-tracker.md).

### Domain docs

Single-context. See [docs/agents/domain.md](docs/agents/domain.md).
