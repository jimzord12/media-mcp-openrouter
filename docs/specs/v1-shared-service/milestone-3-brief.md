# Team lead brief: Milestone 3 of Release Batch v1-shared-service

Written by the batch's Manager on 10 December 2026, at Milestone Briefing.

**The Milestone Start Check passed.** Milestone 3 depends on Milestones 1 and 2, merged into the Batch Branch on 8 December 2026 (#75) and 9 December 2026 (#82). The Pit Stop log's two lines, the Pit Stops after Milestones 1 and 2, are marked ended (#81 and #91).

You are the **Team lead** of the JZ Software Factory in this repository, for **Milestone 3: Live service** (TASK-25) of the Release Batch `v1-shared-service`. Your role file is `jz-software-factory/roles/team-lead.md`, and your profile is `.claude/agents/team-lead.md`. You own this Milestone from its plan to its pull request merged into the Batch Branch.

## Read first

- `AGENTS.md` and `CLAUDE.md`.
- Your role file, and `jz-software-factory/phases/delivery.md` (the whole Milestone Flow). The second Pit Stop's Repair changed it: read Build's rules on test files and on a shared helper's failure matrix, and Task Contract Writing's rule on citing earlier clauses.
- `jz-software-factory/GLOSSARY.md`, as needed.
- `docs/project/project-choices.md`, `docs/project/decision-rights.md` and `docs/project/claude-code.md`, closely its section "In a cloud session".
- `docs/CONVENTIONS.md`: "A new worktree", "Checks by part of the repository" (a tool runs as the project installs it, never by a bare `npx`), "Test support modules", and "Publishing in this repository". Then `docs/OWNER-PREFERENCES.md`.
- Then the Milestone's own files, below.

## The Milestone

- **Its entry:** TASK-25 in the project's backlog (`backlog task view TASK-25 --plain`). Its acceptance criteria are the spec's L1 to L10. L8's closing report and L10's live check belong to Release; this Milestone builds what they run.
- **The Approved Spec:** `docs/specs/v1-shared-service/spec.md`, section 4.2 `live-service`, with the criteria in section 6 and the risks in section 12.
- **The Milestone Map:** `docs/specs/v1-shared-service/milestone-map.md`, row 3. It names the contracts this Milestone builds to and the two comparisons its Review makes:
  - `smoke-live.spec.ts` invokes the smoke script with exactly the variables and arguments `release.yml`'s smoke step passes, and asserts the exit status and the output lines the smoke step and the deploy summary read;
  - `docs/DEPLOY.md` copies Milestones 1 and 2's names verbatim: the Environment's secret names, `RELEASE_ACTORS`, the dispatch inputs and `rollback`'s exact verification command.
  - Its risks column names known traps: node-postgres lets a parsed URL override explicit `ssl`; `NODE_ENV` defaults to `production`; Dockerfile stage-name `FROM`s; and the runbook holds no identifier.
- **What Milestones 1 and 2 left you:** `release.yml`'s smoke step and the deploy script (`scripts/northflank-deploy.mjs`), and their notes, `docs/specs/v1-shared-service/milestone-1-notes.md` and `milestone-2-notes.md`.
- **The Batch Branch:** `batch/v1-shared-service`. Cut the Milestone's branch from it. Its pull request goes into the Batch Branch.
- **The Manager's model,** which each Task's Evaluation Case records: `claude-opus-5-5`.

## The split rule (decisions 26 and 28)

The map expects 8 Tasks, at the Milestone Task Limit. If your cut gives 9 or more, tell the Manager before Build. The Milestone is then delivered as the two named parts:

- **3a:** storage in fixture mode with the production refusal, the store selection in `get_service_info`, the TLS rule and pool options, the connection check, the pinned base images and their lint check, `/readyz` without a reason. Criteria L1, L2, L3, L4, L9.
- **3b:** the smoke script with its integration spec, and the runbook. Criteria L5, L6, L7, L8, L10. Its Review makes the two comparisons.

## Decisions you may not reopen

- Everything in the Approved Spec and the approved Milestone Map.
- The Manager's decisions in `docs/specs/v1-shared-service/manager-decisions.md`, above all 14 (the security bar), 26 and 28 (the splits), 37 and 41 (spec corrections), 55 (one `release.yml` job per mode), and 71 (the deploy's yes).
- A Library Choice the spec leaves open is yours. A Stack Choice goes to the Manager.

## Limits

- **No real Northflank call, no real OpenRouter call, no secret.** Every outside answer is mocked or synthetic; the live checks are Release's. Fixture mode and synthetic media only.
- **The Milestone Task Limit is 8.** The Review Round Limit is 3, with a Review Round Ceiling of 10: from Round 3 on, send each Round's report that did not approve to the Manager before Review Fixes.
- **Tests** follow Build's rules: a separable part's tests in a test file of their own, shared fixtures from `tests/support/` or `shared/tests/support/`.
- **Friction** you meet becomes a Friction Report on the Milestone's branch. **Cost:** record each agent's tokens, tool calls and duration in the milestone evidence.

## This session

- **Mechanics.** You run in a cloud session on the project's environment `media-mcp-openrouter`. Its setup script now puts Node 26 first in the Bash tool's shell; check with `node --version`.
- **Docker, the image and the Compose smoke test.** Follow `docs/project/claude-code.md` exactly:
  - The integration tests' PostgreSQL 18 runs in Docker, started by hand. Docker Hub refused the `postgres:18` pull with 429 several times on 10 December; if it still does, the integration tests go to the Manager.
  - The service image is not built and the Compose smoke test (`pnpm run smoke:compose`, the proof of L1's last part) is not run in this session. The image is checked by the Release workflow's `Build image` job on each push to the Batch Branch. The Compose smoke test runs in a session on the owner's machine, through the Manager. Plan for both: name in Research which criteria need them, and send the Manager the exact commands when the code is ready.
- **Profiles.** Start each agent with its own profile through the Agent tool's agent type.
- **Network.** It is limited. A refused host goes to the Manager, and is never worked around.
- **Budget.** Start one agent at a time. If a rate status reads "rejected": commit, push, tell the Manager, and stop.
- **Merges** into the Batch Branch are the Manager's, with a merge commit. When the Manager approves in Examine, commit Evaluation Case Recording and Result Recording on the branch, and send the Manager the new head. The Manager merges that head.
- **Succession.** If your context runs low, propose a succession to the Manager at a point between Steps with nothing in flight, with a Handoff Note on the Milestone's branch.

## Reports to the Manager

All by `send_message`, "@parent":

- the Tasks you cut, and each Task's answers to the Way Signals (Research);
- a question when you have one;
- the pull request when the Milestone is ready for Examine;
- CLEANED UP at the end, with the leftover refs and the cost rows.
