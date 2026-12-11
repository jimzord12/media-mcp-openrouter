# Milestone Notes of the Repair of the third Pit Stop

## Rejected options

- Changing `shared/compose.yaml` for TASK-57, so that Compose can start `postgres` without the app's secrets: it would send the Compose smoke test back to the owner's machine. A `docker run` line in the README needs no smoke run.
- The development stack's port 54329 for the test database (Form Check R1-6): a running development stack would clash with it, and the URL could reach the development database. The README uses 54330.
- Naming "a Proof Walk or Behaviour Check run" among the agents whose brief gives exact commands (R1-1): a Behaviour Check run's brief is the scenario's and nothing more.
- Listing what counts as Machinery beside the new friction rule (R2-1, R3-1): the glossary owns the term.

## Traps

- **`npm install --global pnpm` under Node 26 warns about install scripts** it did not run; pnpm 12.25.1 works without them.
- **`nvm install 26` in the setup script tries iojs.org,** which the environment's network refuses; with Node 26 already installed it still exits 0.
- **The pnpm on the PATH before this Repair was Node 22's, 10.28.0,** from `/opt/node22/bin`; only the link in `/root/.local/bin` wins over it in the Bash tool.
- **`git log -1 --format=%ae origin/main` no longer finds the owner's address** once a cloud session's commits reach `main`; `--author=@users.noreply.github.com` does, in PowerShell too.

## Left out on purpose

- `docs/HANDOFF.md` still names the owner's address for commits: a dated record.
- The six check-running profiles still say "If your brief gives a pnpm command form" (pass 2, N3): the brief wins, as the conventions say.

## How the work is proven

Each Repair Milestone's evidence file names its proof, as [plan.md](plan.md) planned it: Behaviour Checks with their scenarios, runs and rulings; Proven by Observation for TASK-56 and TASK-60; the Form Check for form, in [form-check/](form-check/).
