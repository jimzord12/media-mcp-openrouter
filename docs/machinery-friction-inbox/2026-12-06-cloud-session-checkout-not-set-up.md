# A cloud session's checkout is not set up for the project

- **State:** Closed, not fixed (Pit Stop after Milestone 2): the setup script installed everything, but Node 26 is not on the non-interactive shell's PATH, as its last "Seen again" line says. Carried on in [the setup script leaves Node 26 off the PATH](2026-12-09-setup-script-leaves-node-26-off-the-path.md)
- **Written by:** Manager, from the Product Analyst's report and its own session, Planning of batch v1-shared-service, 2026-12-06
- **Seen again:** 2026-12-07, Manager, Brief of Milestone 1. For Delivery the cloud machine also lacks Node 26 (it has 22 and 24; `nvm install 26` works), a running Docker daemon (`dockerd` starts by hand), and the project's pnpm version (run as `npx --yes pnpm@12.25.1`). The Team lead's brief carries the commands (decision 30 of the batch's decision log).
- **Seen again:** 2026-12-09, Team lead, Research of Milestone 2 (TASK-24), on the project's environment with its setup script. What worked: Node 26 and the Backlog.md CLI installed under `/opt/nvm/versions/node/v26.15.0/bin`, the skills restored and copied to `.claude/skills/`, the commit identity set to the noreply address, and `npm ci` done at the root. What did not: the PATH. The script adds Node 26 in `~/.bashrc`, which the Bash tool's non-interactive shell does not read, so `node --version` printed v22.23.5 and `backlog` was "command not found" until each command began with `export PATH="/opt/nvm/versions/node/v26.15.0/bin:$PATH"`. An agent that misses it runs the root tests on Node 22, below the root's `engines` (`>=24`).
- **Ratings (Pit Stop after Milestone 1):** Impact Major, Complexity Small, Risk Low. Skips: 0
- **Triage Card (Pit Stop after Milestone 1):** card 3 of 18; the Manager recommends Fix Now

## What happened

In the Claude Code cloud sessions of the Manager and the Product Analyst:

- The commit identity defaulted to an address that is not the owner's noreply address. The local setup check in [the conventions](../CONVENTIONS.md#local-setup-checks) caught it.
- The installed skills were missing.
- The Backlog.md CLI was not installed. The Product Analyst ran it as `npx backlog.md@1.57.4`; the Manager installed it with `npm i -g backlog.md`.

## What it cost

Setup work at the start of each session, and a near miss on a commit with the wrong identity.

## What would have prevented it

A setup script on the cloud environment that installs the Backlog.md CLI and restores the skills, and sets the commit identity, so that every session starts ready.
