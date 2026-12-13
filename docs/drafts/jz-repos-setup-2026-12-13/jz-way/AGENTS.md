# jz-way: agent instructions

[README.md](README.md) says what this repository is.

## Start of every session

1. Read [README.md](README.md) and [docs/digest.md](docs/digest.md).
2. Open this repository's Wayfinder map (the issue labelled `wayfinder:map`), and work by Wayfinder (below). Once a map is cleared and turned into a spec, work by its implementation tickets instead.

## Rules

- **The factory is read-only from here.**
  - You may read `jz-factory`'s contract docs (how a workflow is written, and the SDK's building blocks) to fit this repository's workflows to it.
  - Never change `jz-factory`.
  - Never ask for a factory feature that serves only this repository: the factory must stay an engine for anyone's workflows.
- **Pin what you depend on:**
  - the factory contract's version;
  - every public skill, at an exact version or commit, in a lock file.
- **Take single skills, not whole plugins,** so no other collection's router or hooks come along.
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
