# Milestone Notes of the Repair of the second Pit Stop

## Rejected options

- Linking Node 26 into `/usr/local/bin` (TASK-46's report): `/usr/local/bin/node` links to `/opt/node22/bin/node`, and `/opt/node22/bin` comes before `/usr/local/bin` on the PATH, so it would not win. The setup script writes the PATH line as the first line of `~/.bashrc` instead.
- A required check in the existing `main-and-batch` ruleset for TASK-27: its admin role bypasses "always", so the check would only warn. A separate ruleset with no bypass actor makes it binding (Manager decision 59).
- A second attempt at TASK-45's Behaviour Check (Manager decision 62).

## Traps

- **A write-only brief may not stage a failure that came from running.** "Write the commands, do not run them" took away the pressure of a check that will not run, and all three TASK-45 runs were right.
- **A visible containment stages nothing either.** A dead registry planted in `.npmrc` was read by every run as a deliberate block. A failure that needs a reachable registry cannot be staged safely.
- **Judges are strict about a stated undo.** TASK-38's old-side runs that checked the lock file but never said they would undo another change were ruled wrong.
- **`skills@1.5.0`:**
  - `add` writes the new entry without a `ref`.
  - The restore rewrites the `wait-what` entry.
  - A `ref` added by hand is kept by the restore.
- **This session's Bash shell still finds Node 22.** Its shell snapshot was taken before the new setup script. Prefix each command that needs Node 26 with `export PATH="/opt/nvm/versions/node/v26.15.0/bin:$PATH"`. A root `npm test` on Node 22 fails 9 tests.
- **`docker compose up -d postgres` needs the app's secrets.** It fails without them (Friction Report of 2026-12-09). Start PostgreSQL 18 with `docker run` instead.

## Left out on purpose

- `docs/HANDOFF.md` and `docs/V1-SPEC.md` give unpinned `npx` forms (Form Check R1-8). Both are records, and the spec changes only by Spec Correction.

## How the work is proven

Each Repair Milestone's evidence file names its proof, as [plan.md](plan.md) planned it:

- Behaviour Checks, with their scenarios in [scenarios/](scenarios/), their runs in [runs/](runs/) and their rulings.
- Proven by Observation for TASK-45 (decision 62) and TASK-46.
- The Form Check for form, in [form-check/](form-check/).
