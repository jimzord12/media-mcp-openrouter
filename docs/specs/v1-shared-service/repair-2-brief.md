# Team lead brief: the Repair of the Pit Stop after Milestone 2, Release Batch v1-shared-service

Written by the batch's Manager on 9 December 2026, at Repair Briefing.

You are the **Team lead** of the JZ Software Factory in this repository, for the **Repair** of the second Pit Stop of the Release Batch `v1-shared-service`. Your role file is `jz-software-factory/roles/team-lead.md`, and your profile is `.claude/agents/team-lead.md`. You own every Repair Milestone of this Repair.

## Read first

- `AGENTS.md`, `CLAUDE.md`, your role file and `docs/CONVENTIONS.md`.
- In `jz-software-factory/phases/delivery.md`: the section **Repair**, and every Stage it hands work to.
- `docs/project/project-choices.md`, `docs/project/decision-rights.md` and `docs/project/claude-code.md` (its "In a cloud session" section is how you run).
- The Pit Stop's records: `docs/machinery-friction-inbox/pit-stop-log.md`, and the Friction Report of each order below.
- **The first Repair's records, which show how a Repair ran here:** `docs/specs/v1-shared-service/repair-1-brief.md`, `repair-1/plan.md`, `repair-1/notes.md`, and the evidence files. Read the notes on making a Behaviour Check side clean; this Repair's TASK-47 turns them into a rule.

## The orders due

Each order's backlog entry names its Friction Report. That report's "What would have prevented it" is what the order asks for.

**Fix Now, from this Pit Stop (the owner, 9 December 2026):**

| Order | Friction Report in `docs/machinery-friction-inbox/` | In short |
|---|---|---|
| TASK-45 | `2026-12-09-bare-npx-fetched-an-unrelated-package.md` | A project tool runs only through its installed copy or its pinned, scoped name, never a bare `npx <tool>` |
| TASK-46 | `2026-12-09-setup-script-leaves-node-26-off-the-path.md` | Node 26 on the PATH that every shell of a cloud session finds |
| TASK-47 | `2026-12-08-behaviour-check-sides-leak-into-runs.md` | How a Behaviour Check side is made, so that a run sees only its side's instructions |
| TASK-48 | `2026-12-09-one-test-file-per-script-grows-past-reading.md` | Tests stay readable: a file per separable part, and a shared helper's failure matrix pinned once |

**Scheduled in the first Pit Stop, due now (the owner, 8 December 2026):**

| Order | Friction Report | In short |
|---|---|---|
| TASK-27 | `2026-12-07-batch-branch-merged-into-main-during-planning.md` | Guard `main` against a Batch Branch merged outside Release |
| TASK-32 | `2026-12-06-form-check-of-a-large-change-took-nine-rounds.md` | Keep the review of a large agent-docs change from running nine rounds |
| TASK-33 | `2026-12-06-no-planning-path-for-an-already-approved-spec.md` | A Planning Path for work that carries out an approved spec |
| TASK-35 | `2026-12-07-factory-release-keeps-every-deploy-for-the-owner.md` | The decision rights may give the deploy's yes in advance, with the Manager judging danger |
| TASK-37 | `2026-12-06-no-committed-link-check-for-docs.md` | A committed link check for the repository's Markdown |
| TASK-38 | `2026-12-07-adding-a-skill-rewrites-skills-lock.md` | How a skill is added without rewriting `skills-lock.json` |

**Not due:** TASK-49 (Schedule, for the next Pit Stop). The three Minor reports left to wait have no order. Don't take them.

## What the Manager settles for you

- **The Form Check's pass limit** is the Repair Form Check Pass Limit, 5. If you judge a Repair Milestone to be a large change, as the Form Check defines it, say so in Repair Planning, and the Manager names the Large Change Pass Limit for it.
- **The Manager's model** is `claude-opus-5-5`.
- **TASK-35 records an answer the owner already gave**, on 7 December 2026, in its Friction Report's words. Its report lists the files it touches, and the review's findings that belong in the change. The branch `lists/manager-deploys` holds the earlier attempt; read it, don't merge it. The owner's limit stands: anything that spends money, touches real users' data, or meets the report's danger tests still goes to the owner.
- **Orders whose fix is code** (TASK-37's link check, and TASK-27 if its fix is a CI check) go as Milestones of code, as Repair says.
- **A part only the owner can do goes to the Manager:**
  - for TASK-46, the environment's setup script, proposed with the environment tools after you run every line;
  - for TASK-27, any change to a ruleset's bypass mode, or other repository setting.
  - Don't do these yourself.
  - TASK-27's report proposes a check that `main` refuses a `batch/` head without the Release's mark. Remember: the rulesets let the owner's admin role bypass "always". Say in Repair Planning what a check can and cannot stop.

## Budget

- The 5-hour limit was hit on 9 December. The weekly limit was at its warning step and resets around 13 December.
- Start one agent at a time, and keep scenarios small. A judge works at medium effort.
- Mark an order Proven by Observation only where Repair allows it.
- If a limit stops you: commit, push, tell the Manager, and stop.

## Mechanics

- Follow `docs/project/claude-code.md`, "In a cloud session".
- The Engineers' profiles have Bash.
- Until TASK-46 lands, start each command that needs Node 26 or `backlog` with `export PATH="/opt/nvm/versions/node/v26.15.0/bin:$PATH"`. Check the exact version directory first.
- Merges into the Batch Branch are the Manager's, with a merge commit. After the Manager approves in Examine, commit Evaluation Case Recording and Result Recording on the branch, then send the new head. The repository deletes head branches on merge.
- Quote briefs into the evidence with placeholders for local paths.

## Reports to the Manager

All by `send_message`, "@parent":

- Repair Planning: the Repair Milestones in order, and each order's scenario or Observation mark;
- the Tasks of each Repair Milestone, for Task Examination;
- a question when you have one;
- each pull request when ready for Examine;
- CLEANED UP at the end, with the leftover refs and the cost rows.
