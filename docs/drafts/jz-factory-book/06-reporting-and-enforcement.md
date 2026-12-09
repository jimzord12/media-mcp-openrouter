---
chapter: 6
title: Reporting and enforcement
status: agreed
decisions: [D5, D31, D32]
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
| 2 | **One commit path** (D5, D32) | `jzf step finish` writes the work record and commits in the container, then asks HQ, which pushes through the pusher. **No agent container holds a push credential**, so no other path reaches GitHub; Git hooks refuse other commits on factory branches; `jzf step checkpoint` saves work mid-Step the same way | Any engine |
| 3 | **Engine gate** | A Claude Code Stop hook will not let the agent end its turn while its Step is open, and names the command to run, with a retry cap | Claude Code; Codex to be checked |
| 4 | **Watchdog** | HQ sees in Herdr that a pane went idle with no `finish`, prompts that agent once, then marks it red in the Web App | Any engine |

Five sources feed HQ, near real time:

| Source | Tells HQ | Kind |
|---|---|---|
| Herdr's events, read by HQ through `docker exec` in each container | Each agent's state: idle, working, blocked, done | Observed |
| Docker's event stream | Each container started, stopped, out of memory | Observed |
| `jzf` calls, through the mailbox (D31) | Step started or finished, verdicts, decisions | Claimed |
| Engine hooks (optional) | Each tool call | Observed |
| The engine's usage record (Claude Code's session transcript), read by HQ through `docker exec` when the Step finishes, not by `jzf` | Tokens per Step, priced at the API-equivalent rate; written into `step.finished` | Observed |

**The mailbox (D31).** Each container's `/exchange` folder is shared with the Pi. `jzf` writes a request into `exchange/tmp/`, then renames it into `exchange/requests/`: a rename is atomic, so HQ never reads a half-written file. HQ finds it three ways: a scan of every folder when it starts (requests made while it was down), a file watcher (Linux `inotify`, instant), and a sweep every 30 seconds (a missed event). Each request has an ID; a request already handled gets its old reply again (idempotency), so a crash between acting and replying does no harm. HQ writes the reply the same way, and `jzf` polls for it every 200 ms, for at most two minutes.

**The push (D32).** For each push HQ starts a pusher: a tiny trusted container from its own image, with the Step's workspace mounted read-only and a GitHub token scoped to that one repository, which HQ reads from Doppler on the host and hands over as a file, not an environment variable. The workspace is agent-controlled, and its `.git/config` could redirect a push or run a command even with hooks off. So the pusher never runs Git in it: it creates a fresh, empty repository with its own config (system and global config ignored, no credential helper), fetches from the read-only mount only the exact commit HQ names, and pushes `<commit>:refs/heads/<branch>` to the repository's URL, the branch being the one HQ assigned to that container. `main` is protected on GitHub. It costs a second or two per Step.

**Other actions agents cannot do themselves.** No container holds a GitHub, Vercel or Doppler credential, so every outside action a Step needs is a `jzf` request through the mailbox, which HQ checks against the role and executes with a token from Doppler scoped to that action:

| Request | Used by | HQ does |
|---|---|---|
| `jzf step finish`, `jzf step checkpoint` | Every agent | Push through the pusher |
| `jzf pr open`, `jzf pr merge` | Team lead (Evidence and Pull Request; Merge and Cleanup), Release (Merge and Tag) | Opens or merges the pull request, deletes merged branches |
| `jzf ci run`, `jzf ci wait` | Referee, Release | Asks GitHub Actions for a run on an exact commit, reports its result |
| `jzf deploy wait`, `jzf deploy rollback` | Release (Deploy, Log Watch, Rollback) | Watches Vercel's deploy and logs; rolls back on failure |
| `jzf secret check <name>` | Setup Verify, Pre-launch Check | Looks a secret up in Doppler and Vercel by name, never by value |
| `jzf issue file` | Manager (Friction Triage, D16) | Searches and files issues in the factory's repository |

**Cost.** A subscription has no bill per Step, so the factory prices each Step's tokens at the API rate. That number feeds the measurements of chapter 9, the cost tiles of chapter 17 and the budget cap of chapter 8. When the cap is reached, HQ's guard refuses `jzf step start`; it decides nothing, and the Manager brings the Blocker Decision to the user.

An agent with a shell could still fake a `jzf` call. Observed signals cross-check claims, and HQ flags a mismatch.

## Why this and not something else

- **Instructions alone** were the first version's approach; they depend on the agent remembering.
- **A token inside each agent container** (D32's option B) is simpler, but any package an agent installs could steal it and push, and Git hooks are skipped with `--no-verify`. **HQ pushing from the host on the shared workspace** (option C) would let an agent-controlled `.git` folder run code on the Pi as HQ.
- **Plain commits allowed, checked afterwards** (D5's option B) gives agents more freedom but finds drift only after it happens. Making `jzf step finish` the only commit path prevents it.

## Example

An Implementer finishes coding and stops without reporting. The Stop hook sends it back with "run `jzf step finish …`". On an engine without such a hook (Codex, after version 1), the watchdog prompts it instead. Either way, its work cannot reach GitHub without the event: the agent has no credential to push with.

## For visuals

- Four concentric rings around an agent, labelled Need, One commit path, Engine gate, Watchdog.
