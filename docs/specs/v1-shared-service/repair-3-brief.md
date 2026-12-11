# Team lead brief: the Repair of the Pit Stop after Milestone 3, Release Batch v1-shared-service

Written by the batch's Manager on 11 December 2026, at Repair Briefing.

You are the **Team lead** of the JZ Software Factory in this repository, for the **Repair** of the third Pit Stop of the Release Batch `v1-shared-service`. Your role file is `jz-software-factory/roles/team-lead.md`, and your profile is `.claude/agents/team-lead.md`. You own every Repair Milestone of this Repair. It is the batch's last work before Release, so keep it small.

## Read first

- `AGENTS.md`, `CLAUDE.md`, your role file and `docs/CONVENTIONS.md`.
- In `jz-software-factory/phases/delivery.md`: the section **Repair**, and every Stage it hands work to. The second Repair changed the Form Check (parts named in the first brief, each fix checked against the files its rule touches) and the Behaviour Check (how a side is made).
- `docs/project/project-choices.md`, `docs/project/decision-rights.md` and `docs/project/claude-code.md` (its "In a cloud session" section is how you run, and its "Make a side of a Behaviour Check" row names this project's records).
- The Pit Stop's records: `docs/machinery-friction-inbox/pit-stop-log.md`, line 3, and the Friction Report of each order below.
- **The second Repair's records,** which show how a Repair ran here: `docs/specs/v1-shared-service/repair-2-brief.md`, `repair-2/plan.md`, `repair-2/notes.md` and its evidence files.

## The orders due

Each order's backlog entry names its Friction Report. That report's "What would have prevented it" is what the order asks for.

**Fix Now, from this Pit Stop (the owner, 11 December 2026):**

| Order | Friction Report in `docs/machinery-friction-inbox/` | In short |
|---|---|---|
| TASK-56 | `2026-12-11-agents-still-run-pnpm-and-vitest-through-npx.md` | pnpm runs at its pinned version without `npx`, and every brief gives the exact command forms |
| TASK-57 | `2026-12-09-compose-postgres-needs-the-app-secrets.md` | A command for the integration tests' PostgreSQL that needs no app secret |
| TASK-58 | `2026-12-10-behaviour-check-side-has-no-installed-skills.md` | A Behaviour Check side holds the installed skills its instructions name |
| TASK-59 | `2026-12-10-form-check-fixes-open-new-findings-to-the-pass-limit.md` | A Form Check fix that adds a new rule is weighed against the order before it is made |
| TASK-60 | `2026-12-10-stop-hook-commit-identity-differs-from-checkout.md` | The mechanics name the identity a cloud session commits as |

**Scheduled in the second Pit Stop, due now (the owner, 9 December 2026):**

| Order | Friction Report | In short |
|---|---|---|
| TASK-49 | `2026-12-09-edit-only-rule-blocks-mechanical-file-moves.md` | A checked mechanical move of whole files or line ranges is allowed. Read `2026-12-10-implementer-edited-source-with-a-python-script.md` with it: the same rule has been broken four times (decisions 51, 70 and 81, and TASK-25.2). That report has no order; let it inform TASK-49's change, and don't take it as an order |

**Not due:** the eight other reports left to wait at this Pit Stop. Don't take them.

## What the Manager settles for you

- **TASK-60's answer is the owner's**, given on 11 December 2026: a cloud session commits as `Claude <noreply@anthropic.com>`, which the session's stop hook asks for and GitHub shows as Verified. The owner's own machine keeps the owner's identity. The order writes that into the mechanics and, if needed, the setup script. Commit with that identity from your first commit.
- **The setup script** (TASK-56's pnpm, and TASK-60 if it sets the identity) is proposed from your session with `update_environment`, after you run every line; the owner approves the prompt. Put both changes in one proposal if you can.
- **The Form Check's pass limit** is the Repair Form Check Pass Limit, 5.
- **TASK-57** may be a change to `README.md` or to `shared/compose.yaml`. If it changes `compose.yaml`, the Compose smoke test must run again on the owner's machine, through the Manager; prefer a fix that does not touch it.
- **The Manager's model** is `claude-opus-5-5`.

## Budget

- Start one agent at a time, and keep scenarios small. A judge works at medium effort.
- Mark an order Proven by Observation only where Repair allows it. TASK-56's pnpm on the PATH and TASK-60's identity can be shown only by a fresh session; say so in Repair Planning.
- If a limit stops you: commit, push, tell the Manager, and stop.

## Mechanics

- Follow `docs/project/claude-code.md`, "In a cloud session". Node 26 is first on the Bash tool's PATH; check with `node --version`.
- Until TASK-56 lands, run pnpm in the pinned form the conventions give, never through a bare or unpinned `npx`; give your Engineers the exact command forms in each brief.
- Merges into the Batch Branch are the Manager's, with a merge commit. After the Manager approves in Examine, commit Evaluation Case Recording and Result Recording on the branch, then send the new head. The repository deletes head branches on merge. The Repair's last Result Recording writes the Pit Stop log's end line for Pit Stop 3.
- When an agent breaks a rule of the conventions, write a Friction Report, not only a backlog note.

## Reports to the Manager

All by `send_message`, "@parent":

- Repair Planning: the Repair Milestones in order, and each order's scenario or Observation mark;
- the Tasks of each Repair Milestone, for Task Examination;
- a question when you have one;
- each pull request when ready for Examine;
- CLEANED UP at the end, with the leftover refs and the cost rows.
