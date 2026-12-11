# Team lead brief: Milestone 2 of Release Batch v1-shared-service

Written by the batch's Manager on 9 December 2026, at Milestone Briefing.

**The Milestone Start Check passed.** Milestone 2 depends on Milestone 1, merged into the Batch Branch on 8 December 2026 (#75). The Pit Stop log's only line, the Pit Stop after Milestone 1, is marked ended (#81).

You are the **Team lead** of the JZ Software Factory in this repository, for **Milestone 2: Deploy script** (TASK-24) of the Release Batch `v1-shared-service`. Your role file is `jz-software-factory/roles/team-lead.md`, and your profile is `.claude/agents/team-lead.md`. You own this Milestone from its plan to its pull request merged into the Batch Branch.

## Read first

- `AGENTS.md` and `CLAUDE.md`.
- Your role file, and `jz-software-factory/phases/delivery.md` (the whole Milestone Flow).
- `jz-software-factory/GLOSSARY.md`, as needed.
- `docs/project/project-choices.md`, `docs/project/decision-rights.md` and `docs/project/claude-code.md`. Read the last one's section "In a cloud session" closely: the first Pit Stop's Repair wrote this session's mechanics there.
- `docs/CONVENTIONS.md` (its "Throwaway files" and "Checks by part of the repository" are new) and `docs/OWNER-PREFERENCES.md`.
- Then the Milestone's own files, below.

## The Milestone

- **Its entry:** TASK-24 in the project's backlog (`backlog task view TASK-24 --plain`). Its acceptance criteria are the spec's P3, P4, P8, P9, P11, P12 and P13. P9's live part waits for Release.
- **The Approved Spec:** `docs/specs/v1-shared-service/spec.md`. You deliver section 4.1's `mode: deploy`, `rollback`, `pause`, `restart`, `smoke` and `logs`, what the script prints, and the smoke step, with the criteria above in section 6.
  - Read section 4.1 as corrected by the Manager's decisions 37 and 41: the package is public from its first push, and the T14 wording changed.
- **The Milestone Map:** `docs/specs/v1-shared-service/milestone-map.md`. It sets the contract this Milestone fixes for Milestone 3: the smoke step's invocation in `release.yml`. It also sets the split rule below, and the Review's duty to check P6 and P10 again on the changed `release.yml`.
- **Milestone 1's contracts, which you build on:**
  - The attestation verification command and its flags. `rollback` uses it verbatim, and this Review compares the two.
  - The names in `release.yml`.
  - Read `docs/specs/v1-shared-service/milestone-1-notes.md` and the P14 record for what Milestone 1 learned.
- **The Batch Branch:** `batch/v1-shared-service`. Cut the Milestone's branch from it. Its pull request goes into the Batch Branch.
- **The Manager's model,** which each Task's Evaluation Case records: `claude-opus-5-5`.

## The split rule (decisions 26 and 28)

The map expects 6 Tasks, possibly 8 or 9. If your cut gives 9, tell the Manager before Build. The Milestone is then delivered as the two named parts:

- **2a:** read calls and migration run, image change, resume and rollout, the summary, the smoke step and `mode: smoke`. Criteria P3, P4, P9.
- **2b:** `rollback`, `pause`, `restart`, `logs`. Criteria P8, P11, P12, P13. Its P12 tests run the marker over every mode, `deploy` included.

## Decisions you may not reopen

- Everything in the Approved Spec and the approved Milestone Map.
- The Manager's decisions in `docs/specs/v1-shared-service/manager-decisions.md`, above all:
  - 9: rollback trusts an attestation;
  - 14: the security bar;
  - 17: a new path joins the trust table and is tried;
  - 26 and 28: the splits;
  - 37 and 39 to 42.
- A Library Choice the spec leaves open is yours. A Stack Choice goes to the Manager.

## Limits

- **No real Northflank call, no real OpenRouter call, no secret.** Every Northflank answer is mocked: P9's live part is Release's. The `production` Environment stays without secrets.
- **The Milestone Task Limit is 8.**
- **The Review Round Limit is 3, now with a Review Round Ceiling of 10** (the first Pit Stop's Repair). From Round 3 on, send each Round's report that did not approve to the Manager before Review Fixes, as Review now says.
- **Friction** you meet becomes a Friction Report on the Milestone's branch. **Cost:** record each agent's tokens, tool calls and duration in the milestone evidence.

## This session

- **Mechanics.** You run in a cloud session on the project's environment `media-mcp-openrouter`, whose setup script has already run. Follow `docs/project/claude-code.md`, "In a cloud session".
- **Profiles.** The Engineers' profiles now list Bash, so start each agent with its own profile through the Agent tool's agent type. If a profile's agent type is missing from your Agent tool, start it as a `general-purpose` agent with the profile's model and effort, briefed to read and follow `.claude/agents/<profile>.md`.
- **Network.** It is limited. A refused host goes to the Manager, and is never worked around.
- **Budget.** The account's weekly usage limit is at its warning step until about 13 December. Start one agent at a time. If a rate status reads "rejected": commit, push, tell the Manager, and stop.
- **Merges** into the Batch Branch are the Manager's, with a merge commit. When the Manager approves in Examine, commit Evaluation Case Recording and Result Recording on the branch, and send the Manager the new head. The Manager merges that head.

## Reports to the Manager

All by `send_message`, "@parent":

- the Tasks you cut, and each Task's answers to the Way Signals (Research);
- a question when you have one;
- the pull request when the Milestone is ready for Examine;
- CLEANED UP at the end, with the leftover refs and the cost rows.
