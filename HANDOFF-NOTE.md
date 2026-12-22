# Handoff Note: Release Batch v1-video-submissions

Written by the outgoing Manager (Claude Code cloud session `session_015hxay5FUAEsqUQ1Tk8cfF1`) on 22 December 2026, at [a Manager's succession](jz-software-factory/roles/manager.md#when-its-context-runs-low). The owner agreed to the succession on 22 December 2026 ("I generally do agree with you"). The session the owner talks to, "Project review and next steps", relayed that answer and will start the successor. This note hands over **batch `v1-video-submissions`** and no other.

**The successor's first act:** read this note, then delete it in a pull request that holds only the deletion, merged into `batch/v1-video-submissions`. Do that before you cut any branch or start any role.

## Where the batch stands

- **Batch Branch:** `batch/v1-video-submissions` at `1889d87` (before this note). No role is running, no pull request is open, and no Team lead is left across this handoff.
- **Done:** Milestone 1 (TASK-65, #111), Pit Stop 4 and its Repair (#112 to #115), Milestone 2 (TASK-66, #116), Pit Stop 5 and its Repair (#117, #118, #120, #121; the Pit Stop log's line 5 says it ended), and one records PR (#122).
- **Next:** Milestone 3 (TASK-67, `backlog/tasks/task-67 - Milestone-3-of-v1-video-submissions-Image-requests-the-real-provider-and-the-live-checks.md`), then Release up to Version Tagging.
- **Paused since 12 December 2026, about 11:00 UTC,** by the owner's pause rule below. The owner had not given the signal to resume when this note was written.

## The exact next action

1. Delete this note, as above.
2. Check with the owner that Milestone 3 may start. The pause rule below still holds until the owner says so.
3. **Check the new OpenRouter test key** (see below).
4. Write Milestone 3's brief from `docs/specs/v1-video-submissions/milestone-2-brief.md` as the template, adding the items under "What Milestone 3's brief owes" below. Then start its Team lead, as the earlier Team leads were started (`docs/project/claude-code.md`, and the briefs in `docs/specs/v1-video-submissions/`).

## Not written anywhere else

- **The owner's pause rule (12 December 2026).** When the account's 7-day usage window reaches about 83 to 85 percent, tell every running agent to wrap up: finish its current step, commit and push, report, and pause. Start no new session or Milestone after that, and resume only on the owner's signal. Read the window from a running child session's `rate_limit_event` (`list_events`, kinds `rate_limit_event`). The successor should ask the owner whether this rule still holds.
- **The new OpenRouter test key.** The owner is providing a new test-only key with a 5 USD limit. When this note was written it was not confirmed as saved. The old key expired; a review session got 401 "API key expired" on 22 December 2026. The `media-mcp-openrouter` cloud environment no longer listed an `openrouter.ai` network secret. Before the real call, check that the key is saved as that environment's `openrouter.ai` secret and works, with one read of OpenRouter's key endpoint (`/api/v1/key`), which spends nothing. Never ask for the key in chat.
- **The one real call** ([the spec](docs/specs/v1-video-submissions/spec.md) section 6; [the Milestone Map](docs/specs/v1-video-submissions/milestone-map.md) row 3). It is local only, on the test key, at most 5 US cents, and runs once. The plan is a call of about 2 cents on a very cheap model, 3 seconds at 240p to 480p, as `docs/OWNER-PREFERENCES.md` "Testing with real money" says.
  - Read the key's usage (`/api/v1/key`) before and after the call.
  - Record the model, the settings and the cost in the Task's notes.
  - The Manager makes the call itself, or has it made, in a cloud session on that environment.
  - The Milestone Map's date "before 18 December 2026" was the old key's expiry. Read it as "while the new key is valid".
  - **The call comes before the real `submitVideo` Task's Contract:** U4 and U5 stay open until it runs. Every other Task of Milestone 3 (images, `list_video_models`, the smoke checks 12 to 17, the deploy summary) needs no key and can go first.
- **What Milestone 3's brief owes:**
  - **Who carries a fact recorded as not run.** Form Check Note R3-2 of Repair Milestone 1 of Pit Stop 5: Task Contract Examination now has the Team lead record a fact it cannot run, with its documentation source. No rule says who carries it on. The brief says: the Team lead carries each such fact to the Edge-case Tester's Proof Walk brief, or to the Manager for the real call in Prove.
  - **Provider injection in `createService`.** Milestone 2's evidence (`milestone-2-evidence.md`, "For the Manager") left two items for Milestone 3. `createService` takes no provider client, so Milestone 2's Proof Walk checks 8 of its 14 criteria through a copy of the service's wiring. Give it a test-only provider-client option, and point that walk at it.
  - **The README text** for `generate_video`.
  - **Known limits:** a cloud session cannot build the image or run `pnpm run smoke:compose`. Use the PostgreSQL 18 mirror that `docs/project/claude-code.md` names.
- **No Repair after Milestone 3.** The plan put to the owner: after Milestone 3, run the Pit Stop's Agent Quick Triage and log the friction, but start no Repair, because a new factory, jz-factory, is replacing this one. Confirm this with the owner before that Pit Stop.

## Decisions taken on the owner's behalf that no milestone report listed

The milestone reports covered Milestones 1 and 2. These came after them, or were not in them; each is a row of [the Manager's decisions](docs/specs/v1-video-submissions/manager-decisions.md):

- **23:** the same-database check that #111's review offered was not taken. It is a known limit for the release notes.
- **27:** Pit Stop 5's cards:
  - Fix Now: TASK-87, 88 and 89;
  - Schedule: TASK-90, 91;
  - eight Watching reports closed as fixed.
- **28:** the Editing rule was changed (what it protects, and that it reaches Codex), with no guard on the tool. A guard stays the owner's to weigh.
- **29:** TASK-70 was left for the next Pit Stop, because its proof needs the owner's Windows machine.
- **30:** the Repair plan of Pit Stop 5 was approved, and TASK-71's scope set.
- **31:** TASK-83's PowerShell form was left unchanged. Only the Bash skills copy was changed and proven.
- **Unrecorded in the log:** in Examine of #121, the Manager ruled on finding R2-4 that the Editing rule's "Never" clause need not name an append by redirect. The first sentence, "Change files with the Edit and Write tools", already forbids it. The ruling is in TASK-94's notes.

## Questions waiting on the owner

- Whether the pause rule still holds, and when to resume.
- **TASK-90** (scheduled): whether a Tester's stand-in is expected in Contract First. It roughly doubled Tester cost in Milestone 2, and it found a wrong fact in an approved contract.
- Whether to add a guard on the tool for the Editing rule (decision 28).
- Whether to archive the old `v1-shared-service` Manager session (`Manager · v1-shared-service`). Both of its batches are closed, and its last pull requests, #108 and #110, are merged.
- The stale test-key line in `docs/OWNER-PREFERENCES.md` "Testing with real money" (it names a key that expired on 9 December). It is the owner's file to update.

## Waiting for the next Pit Stop (after Milestone 3)

It is not a Catch-up: it is the second since the Catch-up of Pit Stop 4.

- **Watching:** the reports of orders TASK-72, 82, 83 and 74.
- **Open reports:**
  - the PowerShell skills copy still merges;
  - `mutate.mjs`'s header names only the PowerShell here-string;
  - Vitest writes its caches through a linked `node_modules`;
  - `docs/project/codex.md` has no rule on reading documentation.
- **Orders due:** TASK-70 and TASK-91 (both need the owner's Windows machine), and TASK-90.

## Owner-only steps before the batch is live

- **A new OpenRouter test key,** saved as the environment's `openrouter.ai` secret. Milestone 3 needs it for the real call.
- **Linking `MIGRATION_DATABASE_URL` in Northflank:** secret group `media-mcp-migrate-admin`, the `_ADMIN` URI, the migration job only.
- **The `SMOKE_MCP_TOKEN` GitHub secret.**
- **Pushing the version tag.**
- **The phone check** in the smoke Proof Walk.
- **Merging `batch/v1-video-submissions` into `main`.**

The deploy's yes and the production model default were delegated to the Manager in the owner's package of 11 December 2026 (see the end of `manager-decisions.md`).

## Usage and cost so far

- **Child sessions:**
  - Milestone 1's Team lead: about 54 USD;
  - Pit Stop 4's Repair: about 30 USD;
  - Milestone 2: about 92 USD;
  - Pit Stop 5's Repair: about 94 USD.
- **OpenRouter:** no money spent yet.
- **Usage window:** the 7-day window was at about 80 percent on 12 December, and it reset on 17 December.
