# The environment's setup script leaves Node 26 off the PATH of the Bash tool

- **State:** Watching: Repair Milestone 3 of the second Pit Stop (TASK-52, PR #88) linked Node 26 into `/root/.local/bin` through the setup script, on the owner's approval, and the mechanics say why; Proven by Observation, so `node --version` in a plain Bash call of the next fresh session settles it at the next Pit Stop. It was Open again before that, by the Manager's decision 68, after Repair Milestone 1's `~/.bashrc` line did not reach the Bash tool
- **Seen again:** 10 December 2026, Team lead of the Repair, the first fresh session after PR #84: `node --version` in a plain Bash call printed v22.23.5, though `~/.bashrc`'s first line held the Node 26 PATH. The Bash tool's shell snapshot ends with `export PATH=` and the Claude process's own PATH, written over what `~/.bashrc` set, and that process starts before the setup script runs
- **Written by:** Manager, Inbox Reading of the Pit Stop after Milestone 2 of batch v1-shared-service, 2026-12-09, from the "Seen again" line of [the report on an unprepared cloud checkout](2026-12-06-cloud-session-checkout-not-set-up.md)
- **Ratings (Pit Stop after Milestone 2):** Impact Major, Complexity Small, Risk Low. Skips: 0
- **Triage Card (Pit Stop after Milestone 2):** card 2 of 5; the Manager recommends Fix Now

## What happened

Order TASK-28 of the first Pit Stop gave the project's cloud environment, `media-mcp-openrouter`, a setup script. In Milestone 2, the first session on it, everything the script installs was there: Node 26 and the Backlog.md CLI under `/opt/nvm/versions/node/v26.15.0/bin`, the skills, the commit identity and the root's `npm ci`. But the script puts Node 26 on the PATH through `~/.bashrc`, which the Bash tool's non-interactive shell does not read. `node --version` printed v22 and `backlog` was not found until each command exported the PATH itself.

What was tried: the script's `export PATH=...` line in `/root/.bashrc`, and `nvm install 26` with no default alias.

## What it cost

Every command that needs Node 26 or `backlog` in every cloud session carries an `export PATH=...` prefix, and an agent that forgets it runs on Node 22.

## What would have prevented it

A setup script that makes Node 26 the Node every shell finds: for example by linking its binaries into a directory already on the system PATH, such as `/usr/local/bin`, or by setting the environment's PATH variable. And the mechanics saying how a session checks it (`node --version` in a plain Bash call).
