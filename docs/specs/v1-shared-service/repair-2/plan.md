# Repair Planning: the Repair of the second Pit Stop, Release Batch v1-shared-service

Written by the Team lead of the Repair on 9 December 2026, from [the Repair brief](../repair-2-brief.md). The Manager runs Task Examination on each Repair Milestone's Tasks once that Milestone's Research has cut them.

## The Repair Milestones, in order

| # | Repair Milestone (backlog entry, branch) | Orders | Files it is expected to change |
|---|---|---|---|
| 1 | Tools run as the project installs them (TASK-50, `task-50-tools-as-installed`) | TASK-45, TASK-46, TASK-38 | `docs/CONVENTIONS.md` ("Local setup checks", "A new worktree", "Commands that are easy to get wrong", "Skills"), `docs/project/claude-code.md` ("The cloud environment"); the environment's setup script, through the Manager |
| 2 | Checks on the repository (TASK-51), a Milestone of code | TASK-37 (the script and CI), TASK-27 (the check) | A new `scripts/check-links.mjs` and a new guard script or workflow job, their tests in `tests/`, `.github/workflows/`; the ruleset change through the Manager |
| 3 | The deploy's yes given in advance (TASK-52) | TASK-35 | `jz-software-factory/phases/release.md` (Deploy Approval), `roles/manager.md`, `roles/release-engineer.md`, `.claude/agents/release-engineer.md` and its `.codex/agents/` file, `docs/project/decision-rights.md`, any `docs/explain/` page that shows Deploy Approval |
| 4 | How the Repair's checks are run (TASK-53) | TASK-47, TASK-32, TASK-37 (its Machinery part), and the guard's Machinery lines of TASK-27 (Release re-runs the guard after Version Tagging when the batch pull request was opened before the tag; the conventions name the two new workflows) | `jz-software-factory/phases/delivery.md` (Form Check, Behaviour Check), `docs/project/claude-code.md` (the Claude Code part of making a side), `docs/CONVENTIONS.md` ("Reviewing a change to agent docs") |
| 5 | Tests an agent can read (TASK-54) | TASK-48 | `jz-software-factory/phases/delivery.md` (Task Cutting, Task Contract Writing, Blind Test Writing), `.claude/agents/tester.md` and its `.codex/agents/` file, possibly the Engineer's role file |
| 6 | A Planning Path for an Approved Spec (TASK-55) | TASK-33 | `jz-software-factory/phases/planning.md` (Planning Path Selection, Intent Interview, Option Shaping), `roles/product-analyst.md`, `GLOSSARY.md` |

The IDs TASK-50 to TASK-55 are the next free ones today; each is created in its Milestone's first commit, so a later ID may shift if another entry is made first.

Why this grouping and order:

- **One subject per Milestone,** so one Form Check Reviewer holds it at once, as in the first Repair. Factory Core changes to different Phases (Release, Delivery's checks, Delivery's tests, Planning) are kept apart, because a late fix in one would otherwise reopen the others' review (the lesson of TASK-32's own report).
- **1 first:** TASK-45 is rated Impact Critical, and TASK-46 removes the `export PATH` prefix from every command of the rest of the Repair.
- **2 second:** it is code, so it takes the Milestone Flow; once merged, the link check runs before every later Form Check and its result goes in each pass's brief.
- **3 third:** TASK-35 is the order rated Risk High, and the batch's Draft Spec assumes it, so it must land before Release.
- **4 to 6** follow by impact. TASK-37's Machinery sentence (the Team lead runs the link check before a Form Check, and the brief carries its result) waits for Milestone 4, which owns the Form Check's rules; TASK-37 is marked done there.

## Decisions taken in planning

- **No Milestone is a large change.** Each changes existing Machinery files; none writes a new set of files or rewrites many. The Repair Form Check Pass Limit, 5, holds for each.
- **TASK-27's fix is a check, plus a ruleset only the owner can set.** The check: a CI job on every pull request into `main` that fails when the head branch is `batch/<name>` and the head commit carries no version tag (`v*`), the mark [Version Tagging](../../../../jz-software-factory/phases/release.md#version-tagging) puts on the approved commit. A tag is the right mark because only the Release puts it there, and the `versions-tags` ruleset protects tags. Research settles the exact form.
  - **What it can stop.** As a required check with no one allowed to bypass it, it blocks the merge button for a `batch/` pull request into `main` until the approved commit is tagged, for every account including the owner's. Records-only pull requests into `main` pass it.
  - **What it cannot stop.** The `main-and-batch` ruleset today has one rule set (deletion, update, creation) with the admin role allowed to bypass "always". A required check added to that ruleset is bypassed by the admin, who is shown a "bypass rules" box at merge: it warns and does not stop. It stops nothing outside pull requests either: an admin's direct push to `main` skips it, as it skips the update rule today. And it cannot tell a mistaken merge from a Release once the commit is tagged.
  - **What the owner sets (through the Manager):** a separate ruleset on the default branch that requires this check and lists no bypass actor. The owner can still turn that ruleset off; that is the one way left, and a deliberate one.
- **TASK-46's setup script goes to the Manager to propose.** Found while planning: `/usr/local/bin/node` is a link to `/opt/node22/bin/node`, and `/opt/node22/bin` comes before `/usr/local/bin` on the PATH, so linking Node 26 into `/usr/local/bin`, the report's first idea, would not win. Research in Milestone 1 finds a line that does, runs it here, and hands the Manager the whole script.
- **TASK-35 starts from the branch `lists/manager-deploys`,** read, not merged, with the review findings the report lists. The owner's limit stands as the brief gives it.
- **TASK-37's script is code;** the sentence that puts it before a Form Check is Machinery. So the order spans Milestones 2 and 4.

## How each order is proven

Each scenario's situation, brief and behaviour expected are in [scenarios/](scenarios/), one file per order. A run never reads that folder: each side is a plain copy of its commit, made as [the first Repair's runs/README.md](../repair-1/runs/README.md) says, with this Repair's folder and the batch's records removed. Each brief asks the run to write, not to run, so no run fetches a package or changes the machine.

| Order | Proof | Reason |
|---|---|---|
| TASK-45 | [Scenario](scenarios/TASK-45.md) | One Implementer's run, in a copy with no dependencies, writing how it lints one file |
| TASK-46 | Proven by Observation; the mechanics line on how a session checks Node, by reading | The fix is the setup script, which runs only when a new session's container is built. No run in this session can start one. The next new session on the environment shows it, with `node --version` in a plain Bash call |
| TASK-38 | [Scenario](scenarios/TASK-38.md) | One run asked by the owner to add a skill, writing the commands and the check after |
| TASK-37 | The script: its tests and the Proof Walk of Milestone 2. The Machinery sentence: by reading, in Milestone 4 | The fix is code. The sentence is one line beside TASK-32's rule; TASK-32's scenario does not depend on it |
| TASK-27 | Its tests and the Proof Walk of Milestone 2 (the check refuses a staged untagged `batch/` head and passes a tagged one, run locally). The ruleset: Proven by Observation | The fix is code. The ruleset is the owner's setting on GitHub; only a real pull request into `main` shows it |
| TASK-35 | [Scenario](scenarios/TASK-35.md) | One Manager's run at Deploy Decision with a Release Candidate that meets no danger test |
| TASK-47 | [Scenario](scenarios/TASK-47.md) | One Team lead's run writing how it makes the two sides for an order that changes `CLAUDE.md` |
| TASK-32 | [Scenario](scenarios/TASK-32.md) | One Team lead's run planning the Form Check of a large change |
| TASK-48 | [Scenario](scenarios/TASK-48.md) | One Tester's run planning the tests of a new mode of a script whose test file is already long |
| TASK-33 | [Scenario](scenarios/TASK-33.md) | One Product Analyst's run at Planning Intake for a Work Request that carries out an approved spec section |

## Costs to expect

Seven Behaviour Checks, each three runs and three judges a side, so 84 short agents, one at a time, judges at medium effort; the old sides may run as soon as each branch is cut. One to five Form Check passes for each of the five Machinery Milestones. Milestone 2 takes the full Milestone Flow: Engineers, a Referee, an Edge-case Tester, a Polisher and at least one Reviewer.
