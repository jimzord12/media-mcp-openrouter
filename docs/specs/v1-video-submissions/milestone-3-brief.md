# Team lead brief: Milestone 3 of Release Batch v1-video-submissions

Written by the batch's Manager on 22 December 2026, at Milestone Briefing.

**The Milestone Start Check passed.** Milestone 3 depends on Milestone 2 (TASK-66, merged in PR #116), and the Pit Stop that followed it has ended (the Pit Stop log's line 5).

You are the **Team lead** of the JZ Software Factory in this repository, for **Milestone 3: Image requests, the real provider, and the live checks** of the Release Batch `v1-video-submissions`. Your role file is `jz-software-factory/roles/team-lead.md`, and your profile is `.claude/agents/team-lead.md`: read and follow both. You own this Milestone from its plan to its pull request merged into the Batch Branch.

This batch runs unattended, as the owner's experiment: the Manager decides on the owner's behalf (`docs/specs/v1-video-submissions/manager-decisions.md`). Every question that would go to the owner comes to the Manager, as always.

## Read first

- `AGENTS.md` and `CLAUDE.md`. This cloud session runs Linux with bash. Check `node --version` prints v26 before the first command that needs Node, as `docs/project/claude-code.md` says.
- Your role file, and `jz-software-factory/phases/delivery.md` (the whole Milestone Flow). The Repair of Pit Stop 5 changed Task Contract Examination: read it as it is now.
- `jz-software-factory/GLOSSARY.md`, as needed.
- `docs/project/project-choices.md`, `docs/project/decision-rights.md` and `docs/project/claude-code.md`, closely its section "In a cloud session".
- `docs/CONVENTIONS.md`: "A new worktree", "Throwaway files", "Checks by part of the repository", "Commands that are easy to get wrong", "Publishing in this repository". Commit as `Claude <noreply@anthropic.com>`. Then `docs/OWNER-PREFERENCES.md`.
- Milestone 2's records, which this Milestone builds on: `milestone-2-notes.md`, `milestone-2-evidence.md` (closely "What a test cannot show" and "Still open") and `proof-walk-milestone-2/`, all beside this brief.
- `real-submission.md` and `openrouter-video-api-notes.md` (section 8 is new), beside this brief.
- Then the Milestone's own files, below.

## The Milestone

- **Its entry** in the project's backlog: **TASK-67** (`backlog task view 67 --plain`). Name the Milestone's branch `task-67-<short name>`. Its text and the Milestone Map name a test key that expires on 18 December 2026; that key is gone, and decision 33 replaces it.
- **The Approved Spec:** `docs/specs/v1-video-submissions/spec.md`. This Milestone delivers what the Milestone Map's row 3 names: from section 4.2, step 2's re-lookup, steps 5 and 8 with images, the one-transaction release and the real `submitVideo`; from section 4.3, `generate_video` with images, `list_video_models` (11 tools), smoke checks 12 to 17 and the deploy's run summary; from section 4.4, the runbook's smoke-user key sentence and the phone check. Its criteria: V1, V4, V15 and V17 to V21. V20 is proven in Release: this Milestone writes the phone-check text, and its evidence lists V20 as open.
- **The Milestone Map:** `docs/specs/v1-video-submissions/milestone-map.md`: row 3's proof idea and risks, the expected Tasks (about 5), and the shared files. The final cut of the Tasks is yours, in Research.
- **The Batch Branch:** `batch/v1-video-submissions`. Cut the Milestone's branch from it. Its pull request goes into the Batch Branch.
- **The Manager's model,** which each Task's Evaluation Case asks for: not reported in the repository, because the session's rules keep it out of pushed files.

## Also part of this Milestone

- **A provider client for `createService`** (decision 35). `ServiceResources` gains an optional `openRouter`, beside `fetch`, `uploadObjects` and `now`. `main.ts` never passes it. Milestone 2's Proof Walk drops its copy of the service's wiring and uses it, and still passes.
- **The gate opens.** `generate_video` refuses while the provider is `openrouter`; that refusal and the real client's placeholder go once the real `submitVideo` is there. `lookup`'s path for a provider other than the fake can then run, and gets its test.
- **The refusal replies** for `403` and `413` are widened as decision 34 says.
- **`README.md`** describes `generate_video` and `list_video_models` for a user.

## The real call is already made

The spec's one real submission (section 6) was made by the Manager on 22 December 2026, so the real `submitVideo` Task waits for nothing. `real-submission.md` holds the request, the answer and the cost.

- Copy its model, settings and cost into that Task's notes, as the spec asks.
- **Nobody makes another.** This environment's proxy adds a real, paid key to every request to `openrouter.ai`, whatever key the request carries. So no agent, test, walk or probe sends anything to that host, not even a read or a request with a fake key. Say this in the brief of every agent that runs code, and run the service with `MEDIA_PROVIDER=openrouter` only with a mocked `fetch`.
- U4 is settled and U5 stays open, as that file says.

## Decisions you may not reopen

- Everything in the Approved Spec and the approved Milestone Map, and the Manager's decisions, among them 6 to 8, 15 and 32 to 35.
- A Library Choice the spec leaves open is yours. A Stack Choice goes to the Manager.

## Limits

- **No OpenRouter call, no Northflank call, no secret, no production database.** Every outside answer is mocked or a local stand-in.
- **A fact you record as not run** in Task Contract Examination has a carrier: you. Hand each one to the Edge-case Tester in its Proof Walk brief, or, when only a real call could show it, to the Manager in Prove. List them in the evidence with what became of each.
- **PostgreSQL 18:** start the Docker daemon by hand and the database as `docs/project/claude-code.md` ("In a cloud session") says, with its mirror when Docker Hub refuses, and record what it says.
- **A documentation page** the session cannot read is read as `docs/project/claude-code.md` says: a `web-fetch` agent first, then your web-scraping connector if your session lists it; your agents ask you.
- **Smoke runs and image builds** are not possible in a cloud session. `smoke-live.mjs` runs against a local service in fake mode, which V19 asks for.
- **The Milestone Task Limit is 8**; about 5 Tasks are expected. The Review Round Limit is 3: from Round 3 on, send each Round's report that did not approve to the Manager before Review Fixes.
- **Money and users' data are the risks:** nothing is ever submitted twice, no job leaves `reserved` with an upload still claimed (V15's injected faults), and no key, prompt body or image byte reaches an error or a log.
- **Friction** you meet becomes a Friction Report on the Milestone's branch, or a "Seen again" line on the report that already has it. No Repair follows this Milestone (decision 32), so spend no more on friction than writing it down. The Editing rule is the one broken most, by the Manager too: change files with the Edit and Write tools, never by a script or a redirect, and say so in each brief.
- **Cost:** record each agent's tokens, tool calls and duration in the milestone evidence.

## This session

- **Profiles.** Start each agent with its own profile through the Agent tool's agent type.
- **Network.** It is limited. A refused host goes to the Manager, and is never worked around.
- **Budget.** Start one agent at a time, except the Implementer and the Tester of one Task, which may run together. If a usage limit stops you: commit, push, tell the Manager if you can, and stop.
- **The owner's pause rule.** At about 83 to 85 percent of the account's 7-day usage window, the Manager tells you to wrap up. Then finish the current step, commit and push, report, start nothing new, and wait for the Manager.
- **Merges** into the Batch Branch are the Manager's, with a merge commit. When the Manager approves in Examine, commit Evaluation Case Recording and Result Recording on the branch, and send the Manager the new head. Remote branches are left for the owner.
- **Succession.** If your context runs low, propose a succession to the Manager at a point between Steps with nothing in flight, with a Handoff Note on the Milestone's branch.

## Reports to the Manager

All by `send_message`, `session_id: "@parent"`:

- the Tasks you cut, and each Task's answers to the Way Signals (Research);
- a question when you have one;
- one line when each Task is committed, so the Manager can watch the usage window;
- the pull request when the Milestone is ready for Examine;
- CLEANED UP at the end, with the leftover refs and the cost rows.
