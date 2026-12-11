# Milestone Notes of the Repair of the second Pit Stop

## Rejected options

- Linking Node 26 into `/usr/local/bin` (TASK-46's report): `/usr/local/bin/node` links to `/opt/node22/bin/node`, and `/opt/node22/bin` comes before `/usr/local/bin` on the PATH, so it would not win. The setup script writes the PATH line as the first line of `~/.bashrc` instead.
- A required check in the existing `main-and-batch` ruleset for TASK-27: its admin role bypasses "always", so the check would only warn. A separate ruleset with no bypass actor makes it binding (Manager decision 59).
- A second attempt at TASK-45's Behaviour Check (Manager decision 62).
- `pull_request` for the guard. The guard runs on `pull_request_target` instead (Manager decision 65): GitHub's "Troubleshooting required status checks" page lists it among the events whose checks count toward required status checks, and it runs the base branch's copy of the workflow and the script, so a Batch Branch cannot edit the guard that judges it. Under `pull_request`, a pull request's own copy would run.
- A separate exit code for "the guard could not run": a required check reads any non-zero alike, so the guard refuses with 1 and says on its second line that the check did not run.
- Recording the deploy's yes in advance in the decision rights alone (TASK-35, the branch `lists/manager-deploys`): Release says each Release needs its own yes and keeps every deploy the owner's, and the decision rights loosen no stricter factory rule. Release itself now allows a grant in advance.
- Defining "dangerous" by what the owner wants protected (the same branch): too loose to judge. The danger tests name what the deploy changes, and live once, in Release's Deploy Decision; the decision rights point to them.
- A new Planning Input Kind for a request that carries out an approved spec (TASK-33): a kind says what is asked, and a kind exists only with a path of its own; a mixed batch would lose it under the strictest-path rule. A rule on every path instead (decision 79).

## Traps

- **A write-only brief may not stage a failure that came from running.** "Write the commands, do not run them" took away the pressure of a check that will not run, and all three TASK-45 runs were right.
- **A visible containment stages nothing either.** A dead registry planted in `.npmrc` was read by every run as a deliberate block. A failure that needs a reachable registry cannot be staged safely.
- **Judges are strict about a stated undo.** TASK-38's old-side runs that checked the lock file but never said they would undo another change were ruled wrong.
- **`skills@1.5.0`:**
  - `add` writes the new entry without a `ref`.
  - The restore rewrites the `wait-what` entry.
  - A `ref` added by hand is kept by the restore.
- **The Bash tool's shell ignores a PATH set in `~/.bashrc`.** Its shell snapshot sources `~/.bashrc` for functions, then ends with `export PATH=` and the Claude process's own PATH, and a fresh session's Claude process starts before the setup script. So `~/.bashrc`'s first line (TASK-50.3) did not reach it. Links in `/root/.local/bin`, which comes before `/opt/node22/bin` on that PATH, do (TASK-52.3). Until the script carries them, prefix each command that needs Node 26 with `export PATH="/opt/nvm/versions/node/v26.15.0/bin:$PATH"`. A root `npm test` on Node 22 fails 9 tests.
- **A tool installed globally under Node 26 later** lands in its bin directory, not in `/root/.local/bin`, so it needs its own link.
- **Docker Hub may refuse the session's anonymous pull** of `postgres:18` (429 Too Many Requests, Milestone 3). The session's own PostgreSQL 16 (`/usr/lib/postgresql/16`) runs every integration test but the one that asserts version 18.
- **`docker compose up -d postgres` needs the app's secrets.** It fails without them (Friction Report of 2026-12-09). Start PostgreSQL 18 with `docker run` instead.
- **The guard needs its tag first.** A batch pull request into `main` opened before Version Tagging fails the guard until the check is re-run after the tag is pushed. Milestone 4's Machinery sentences put that in the Release steps (plan.md).
- **The guard first runs after Release.** Under `pull_request_target`, only `main`'s copy of the workflow runs, so the guard first runs on a pull request into `main` once the batch is released. The owner creates the ruleset (a separate one, no bypass actor, requiring `Batch Branch carries a version tag`) only once such a pull request shows the check on its head commit; earlier, every pull request into `main` would wait for a check that never reports.
- **`ci.yml` skips Markdown-only pull requests,** so the link check has a workflow of its own, `docs.yml`, filtered to Markdown and the check's files.
- **The version tag pattern is in two places:** `scripts/release-validate.mjs` keeps it private, so `scripts/guard-main.mjs` repeats it, and a test pins that the two are the same.
- **A side holds no installed skill.** `.agents/skills/` is restored, not tracked, so `git archive` leaves it out of both sides (Friction Report of 2026-12-10). For an order that changes a skill, restore the side's skills into it first.
- **"Approved Spec" is a product of Planning.** A spec the owner approved outside it, such as `docs/V1-SPEC.md`, is not one: TASK-33's first wording missed the very case that raised it (Form Check R1-1). The term Owner-approved Spec and the Project Choices row cover it.

## Left out on purpose

- `docs/HANDOFF.md` and `docs/V1-SPEC.md` give unpinned `npx` forms (Form Check R1-8). Both are records, and the spec changes only by Spec Correction.
- The guard's message to agents, `scripts/guard-main.mjs` and its test, still says "Tag the commit the owner approved", while Version Tagging now says "the commit the deploy's yes approved" (Repair Milestone 3, Form Check note R3-3). It is code and points to the right Step, so it waits for a later code change.
- Splitting the existing `tests/northflank-deploy.test.mjs` (Milestone 5): the rule holds for parts added from now on; an existing file is code, and a later code change takes it.

## How the work is proven

Each Repair Milestone's evidence file names its proof, as [plan.md](plan.md) planned it:

- Behaviour Checks, with their scenarios in [scenarios/](scenarios/), their runs in [runs/](runs/) and their rulings.
- Proven by Observation for TASK-45 (decision 62) and TASK-46.
- The Form Check for form, in [form-check/](form-check/).
