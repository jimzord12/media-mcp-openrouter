# Milestone Notes of the Repair of the third Pit Stop

## Rejected options

- Changing `shared/compose.yaml` for TASK-57, so that Compose can start `postgres` without the app's secrets: it would send the Compose smoke test back to the owner's machine. A `docker run` line in the README needs no smoke run.
- The development stack's port 54329 for the test database (Form Check R1-6): a running development stack would clash with it, and the URL could reach the development database. The README uses 54330.
- Naming "a Proof Walk or Behaviour Check run" among the agents whose brief gives exact commands (R1-1): a Behaviour Check run's brief is the scenario's and nothing more.
- Listing what counts as Machinery beside the new friction rule (R2-1, R3-1): the glossary owns the term.
- A procedure for splitting existing mixed test files, or any other rule for them, in TASK-59's scenario: it is the very kind of added rule the change tells the Team lead to weigh against the order.
- Naming the skill in TASK-58's brief (attempt 1): it handed the run the answer, so the old side could not be red.
- `diff` or `cmp` for TASK-49's byte check (R1-3): in Windows PowerShell `diff` is `Compare-Object`, not byte for byte; `git diff --no-index --exit-code` is, in both shells.
- PowerShell copy commands for the move, and "Never rewrite a file" in place of "source" (R1-3, R2-3): left open by Manager decision 94.

## Traps

- **`npm install --global pnpm` under Node 26 warns about install scripts** it did not run; pnpm 12.25.1 works without them.
- **`nvm install 26` in the setup script tries iojs.org,** which the environment's network refuses; with Node 26 already installed it still exits 0.
- **The pnpm on the PATH before this Repair was Node 22's, 10.28.0,** from `/opt/node22/bin`; only the link in `/root/.local/bin` wins over it in the Bash tool.
- **`sed -n '<from>,<to>p' f > f` empties `f` before it is read;** what stays in the original is written to a new file first.
- **The skills restore rewrites `skills-lock.json`** in the side; a side has no `.git`, so the lock is put back from the side's own tar, kept outside the side.
- **`git log -1 --format=%ae origin/main` no longer finds the owner's address** once a cloud session's commits reach `main`; `--author=@users.noreply.github.com` does, in PowerShell too.

## Left out on purpose

- `docs/HANDOFF.md` still names the owner's address for commits: a dated record.
- The six check-running profiles still say "If your brief gives a pnpm command form" (pass 2, N3): the brief wins, as the conventions say.

## How the work is proven

Each Repair Milestone's evidence file names its proof, as [plan.md](plan.md) planned it: Behaviour Checks with their scenarios, runs and rulings; Proven by Observation for TASK-56 and TASK-60; the Form Check for form, in [form-check/](form-check/).
