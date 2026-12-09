# Node 26 and the backlog CLI are not on the tool shell's PATH in a cloud session

- **State:** Open
- **Written by:** Team lead, Milestone 2 of batch v1-shared-service (TASK-24), 2026-12-09, in Research

## What happened

`docs/project/claude-code.md`, "The cloud environment", says a session on the environment starts with "Node 26 first on the shell's `PATH`" and the Backlog.md CLI. In the Team lead's session the Bash tool's shell had `/opt/node22/bin` first: `node --version` printed v22.23.5 and `backlog` was "command not found". The setup script had put the line `export PATH="/opt/nvm/versions/node/v26.15.0/bin:$PATH"` in `~/.bashrc`, which the tool's non-interactive shell does not read. Node 26 and `backlog` were there, under `/opt/nvm/versions/node/v26.15.0/bin`.

## What it cost

A few minutes of searching, and every later command that needs `node`, `npm`, `npx` or `backlog` starts with that `export`. An agent that does not notice runs the root tests on Node 22, below the root's `engines` (`>=24`), and may read a pass or a failure that Node 26 would not give.

## What would have prevented it

The setup script putting Node 26 first where a non-interactive shell reads it (for example `/etc/environment`, or links in `/usr/local/bin`), or the mechanics file naming the `export` line every Bash command starts with, and each brief passing it on.
