# jz-hub: agent instructions

This repository is the control hub: the charter, the plan across the two projects, and the history. It holds no product code. [README.md](README.md) says what the two projects are.

## Start of every session

1. Read [README.md](README.md), then [charter.md](charter.md), then [docs/digest.md](docs/digest.md).
2. If [HANDOFF.md](HANDOFF.md) exists, read it and continue from it.
3. Otherwise open the charter map (the issue labelled `wayfinder:map`) and work by Wayfinder (below).

## Rules

- **Plan with Wayfinder.**
  - A map's tickets are questions, never build work.
  - One ticket per session (research tickets excepted): claim it, resolve it, post the answer as a comment, close it, add one line under the map's **Decisions so far**, then stop.
  - Building happens in the project repositories, after a map is cleared and turned into a spec.
- **Keep the one-way rule.**
  - jz-way may read jz-factory's contract; jz-factory never knows jz-way.
  - When you write something meant for `jz-factory`, never name jz-way, its playbooks, golden paths or conventions in it.
- **The archive is frozen.**
  - Never edit `archive/`.
  - Cite it by path.
  - Anything new goes into a ticket, the digest or the charter, not the archive.
- **Write for the owner:**
  - Plain, direct language, and short; lead with the answer.
  - Explain an uncommon term in a few words on first use.
  - One realistic example beats an abstract definition.
  - Never assume the owner read earlier messages or files: restate the context the answer needs.
  - Ask one thing at a time, and keep each message small.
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
