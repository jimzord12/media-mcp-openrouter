---
chapter: 6
title: Reporting and enforcement
status: agreed
decisions: [D5, D31, D32, D38, D40]
updated: 2026-12-09
---

# 6. Reporting and enforcement

## The problem

A live view and a reliable record need every agent to tell HQ when a Step starts and ends. An instruction to "report" is easy to forget, and an agent's word is a claim, not proof.

## How it works

Four layers, from soft to hard:

| # | Layer | How | Works on |
|---|---|---|---|
| 1 | **Need** | `jzf step start` returns the Step's brief; `jzf step finish` returns what comes next. An agent that skips them has no work | Any engine |
| 2 | **One commit path** (D5, D32) | `jzf step finish` writes the work record and commits in the container, then asks HQ, which pushes through the Git keeper. **No agent container holds a push credential**, so no other path reaches GitHub; Git hooks refuse other commits on factory branches | Any engine |
| 3 | **Engine gate** | A Claude Code Stop hook will not let the agent end its turn while its Step is open, and names the command to run, with a retry cap | Claude Code; Codex to be checked |
| 4 | **Watchdog** | HQ sees in Herdr that a pane went idle with no `finish`, prompts that agent once, then marks it red in the Web App | Any engine |

Four sources feed HQ, near real time:

| Source | Tells HQ | Kind |
|---|---|---|
| Herdr's events, read by HQ through `docker exec` in each container | Each agent's state: idle, working, blocked, done | Observed |
| Docker's event stream | Each container started, stopped, out of memory | Observed |
| `jzf` calls, through the mailbox (D31) | Step started or finished, verdicts, decisions | Claimed |
| The engine's usage record (Claude Code's session transcript), read by HQ through `docker exec` when the Step finishes, not by `jzf` | Tokens per Step, priced at the API-equivalent rate; written into `step.finished` | Observed |

**The mailbox (D31).** Each container's `/exchange` folder is shared with the Pi. `jzf` writes a request into `exchange/tmp/`, then renames it into `exchange/requests/`: a rename is atomic, so HQ never reads a half-written file. HQ finds it two ways: a scan of every folder when it starts (requests made while it was down), then a poll of every folder each second. A few folders polled each second cost nothing, and unlike a file watcher a poll cannot miss an event. Each request has an ID; a request already handled gets its old reply again (idempotency), so a crash between acting and replying does no harm. HQ writes the reply the same way, and `jzf` polls for it every 200 ms, for at most two minutes.

**The Git keeper (D32, D38, D40).** One trusted component does all of the factory's Git traffic with GitHub: a long-running trusted container from its own image, holding each product's bare **mirror** and HQ's GitHub tokens (read from Doppler on the host and handed over as files, not environment variables). No agent container holds a GitHub credential, so it does both directions for them:

- **Code coming in.** Product repositories are private, so a container cannot clone or fetch by itself. When HQ creates a container, the Git keeper clones from the mirror into the run's workspace, before any agent runs there. The mirror is mounted read-only in every container of that project as the `origin` remote. `jzf sync` asks the Git keeper to fetch GitHub into the mirror; the agent then runs `git fetch origin` against it. A new Milestone's container starts from the batch branch with every merged Milestone in it.
- **Work going out.** The Step's workspace is mounted read-only into the Git keeper. It is agent-controlled, and its `.git/config` could redirect a push or run a command even with hooks off, so the Git keeper never runs Git in it: it fetches only the exact commit HQ names into a fresh repository with its own config (system and global config ignored, no credential helper), and pushes `<commit>:refs/heads/<branch>` to the repository's URL, the branch being the one HQ assigned to that container. `main` is protected on GitHub. It costs a second or two per Step.

**Branches (D38).**

| Container | Commits on | Reaches the next level by |
|---|---|---|
| Project (`<project>-plan`) | `plan` | Planning's last Step: `jzf pr merge` into `main`; HQ then creates `batch/<name>` from `main` |
| Release Batch | `batch/<name>` (the Manager's records) | Holds the merged Milestones |
| Milestone | `m/<id>`, one Task after another in one worktree (D40) | Merge and Cleanup merges `m/<id>` into `batch/<name>` by pull request |
| Release | `batch/<name>` | Merge and Tag merges it into `main` |

The Git keeper pushes fast-forward only. A rejected push makes the Step `waiting: external (push)`; `jzf sync` and a rebase inside the container clear it.

**Other actions agents cannot do themselves.** No container holds a GitHub, Vercel or Doppler credential, so every outside action a Step needs is a `jzf` request through the mailbox, which HQ checks against the role and executes with a token from Doppler scoped to that action:

| Request | Used by | HQ does |
|---|---|---|
| `jzf step finish` | Every agent | Push through the Git keeper |
| `jzf sync` | Every agent | The Git keeper fetches GitHub into the project's mirror |
| `jzf pr open`, `jzf pr merge` | Team lead (Evidence and Pull Request; Merge and Cleanup), Release (Merge and Tag) | Opens or merges the pull request, deletes merged branches |
| `jzf ci run`, `jzf ci wait` | Full Verification, Release | Asks GitHub Actions for a run on an exact commit, reports its result |
| `jzf deploy wait`, `jzf deploy rollback` | Release (Deploy, Log Watch, Rollback) | Watches Vercel's deploy and logs; rolls back on failure |
| `jzf secret check <name>` | Setup Verify, Pre-launch Check | Looks a product secret up in Vercel's API by name, never by value |
| `jzf issue file` | Manager (Friction Triage, D16) | Searches and files issues in the factory's repository, only while it is private; while it is public, HQ holds each issue for the owner's tap in the Web App, since a prompt injection could make the Manager leak product details |

**Cost.** A subscription has no bill per Step, so the factory prices each Step's tokens at the API rate. That number feeds the measurements of chapter 9, Pulse's cost of the day and `jzf report` (chapter 17), and the budget cap of chapter 8. When the cap is reached, HQ's guard refuses `jzf step start` for every Step except the Manager's Blocker and decision Steps; it decides nothing, and the Manager brings the Blocker Decision to the user and commits the answer (a raised cap) as a decision.

An agent with a shell could still fake a `jzf` call; that is why every check that gates a merge runs on CI (chapter 15).

## Why this and not something else

- **A file watcher plus a 30-second sweep for the mailbox, a pusher container started per push, a separate mirror on the host, engine hooks as a fifth source, and `jzf step checkpoint`** (9 December 2026, cut the same day in review Round 3, D40): more parts than one owner and one Milestone at a time need. A poll cannot miss an event; one Git keeper has one credential path instead of two; a Step is small enough not to need a mid-Step push.
- **Instructions alone** were the first version's approach; they depend on the agent remembering.
- **A token inside each agent container** (D32's option B) is simpler, but any package an agent installs could steal it and push, and Git hooks are skipped with `--no-verify`. **HQ pushing from the host on the shared workspace** (option C) would let an agent-controlled `.git` folder run code on the Pi as HQ.
- **Plain commits allowed, checked afterwards** (D5's option B) gives agents more freedom but finds drift only after it happens. Making `jzf step finish` the only commit path prevents it.

## Example

An Implementer finishes coding and stops without reporting. The Stop hook sends it back with "run `jzf step finish …`". On an engine without such a hook (Codex, after version 1), the watchdog prompts it instead. Either way, its work cannot reach GitHub without the event: the agent has no credential to push with.

## For visuals

- Four concentric rings around an agent, labelled Need, One commit path, Engine gate, Watchdog.
