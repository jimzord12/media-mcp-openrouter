# Handoff Note: the next Release Batch, run unattended as an experiment

Written by the Manager of `v1-shared-service` and `v1-deploy-fix` on 11 December 2026, as [the Manager's role file](jz-software-factory/roles/manager.md) says a Manager with no Batch Branch yet hands over. **It hands over one Release Batch: the next one, not yet picked into a branch.** It does not hand over `v1-deploy-fix` (release `v1.0.1`) or `v1-shared-service`: their Manager is still running and closes them itself.

Read it, then delete it in a pull request that holds only that deletion, before you cut any branch or start any role, as the role file says.

## The experiment, in the owner's words

On 11 December 2026, about 18:15 UTC, in the outgoing Manager's session, the owner set part of the factory's rules aside for this one batch, to see what an unattended run produces. The owner accepts that decisions taken without them may be less accurate. The owner's words: "We can try to bypass a little bit the rules only for this release batch, which is an experiment … I also want you to do all the pit stop decisions for me … let's go into a little bit on the dangerous zone to test a few things out." The package the owner accepted, for this batch only:

1. **The Manager decides on the owner's behalf**, and records each decision with its reason in the batch's decision log, for the owner to review later:
   - picking the batch (below);
   - the Intent Interview and the Assumptions Check: the Product Analyst and the Solutions Architect put their questions to the Manager, which answers from [the V1 specification](docs/V1-SPEC.md), the Work Requests and the earlier planning in their backlog tasks;
   - the yes of Spec Approval and of Milestone Map Approval;
   - every Stack Choice, and the production model default for video generation;
   - every Triage Card's outcome in each Pit Stop, Pit Stop 4 included;
   - the deploy's yes. Spending stays within Northflank's free allowance, and the release smoke test uses the fake provider.
2. **Agents merge into `main` themselves**, always with "Create a merge commit": records-only pull requests, and the Batch Branch after its deploy passed.
3. **Agents may create the version tag** if they find a way. Tested on 11 December 2026: a cloud session cannot. The proxy refuses `git push` of a tag and every write under `git/refs`, and every GitHub Actions secrets path. So the tag push and any GitHub secret stay the owner's.
4. **An OpenRouter test key** is saved on the `media-mcp-openrouter` cloud environment for host `openrouter.ai`. The proxy adds it; no variable holds it. It has a hard limit of 5 USD and expires on 18 December 2026. `GET https://openrouter.ai/api/v1/key` reads its limit and usage for free. Use it for the fewest real calls that check what fakes cannot, such as the real shapes of the video API's answers. Record each call and its cost.
5. **Not included:** deleting anything, secrets, the database, spending beyond that key's limit, changes to the owner's accounts.

The owner's safety rules in [the owner preferences](docs/OWNER-PREFERENCES.md) and [AGENTS.md](AGENTS.md) still hold outside this list. A session's own auto-mode safety check may still refuse an action the package allows. Point to this note. If it still refuses, record the refusal, stop that thread of work, and go on with the rest. Never route around a refusal.

## The batch to pick

- **DRAFT-15** (the push build prunes the image the live service points to), a Bug Report on the Release path, with no Size Score yet.
- **DRAFT-7** (reserve video submissions atomically), Size Score 4, the base of the remaining V1 work (DRAFT-8, -9 and -10 build on it).
- Together they should stay under the Batch Size Cap of 8. If Planning scores them over it, take DRAFT-15 alone first. A suggested name: `v1-video-submissions`.
- Mark the picked drafts with the label `batch:<name>` on `main` before cutting `batch/<name>` from that commit, as the outgoing Manager did for `v1-deploy-fix`.

## What will still stop the run, and where to wait

- **Pit Stop 4 is owed, and it is a Catch-up** (see `docs/machinery-friction-inbox/pit-stop-log.md`). The owner let `v1-deploy-fix` release without a Pit Stop, so Pit Stop 4 runs after this batch's first Milestone. The Manager decides its Triage Cards (point 1). Expect a long Repair.
- **The version tag and the smoke token** (`SMOKE_MCP_TOKEN` in the `production` Environment) need the owner's hands. Bring the batch to the Version Tagging step, prepare the exact commands, and wait there.
- **A new Northflank secret or variable** on the service or the job is the owner's. The cloud environment's Northflank token (role `media-mcp-operator`) reads, resumes, pauses, restarts, changes the image and runs the migration job, and nothing more.
- **The owner's phone check** in the smoke Proof Walk waits for the owner.

## How the owner wants to work

- Reply in the Response Layout of [the owner preferences](docs/OWNER-PREFERENCES.md). Short, plain answers, and short UI steps. A plain "yes" accepts your recommendation.
- Never ask for a credential in chat. Use the cloud session's secure credential form.
- Commit as `git -c user.name=Claude -c user.email=noreply@anthropic.com`.
- **The usage limit.** `get_session` shows `rate_limit_info` (the five-hour window and when it resets). Before a long stretch, schedule a check-in into your own session with `send_later` about every hour, so that work resumes after a reset. On each check-in, read your notifications and send "continue" to any child session that stopped mid-task.

## The state of things at handover

- **`main`** holds `v1.0.0`'s code (released, then rolled back with `mode: pause`). `v1.0.1`, which fixes the deploy's first read of a paused service, is being released from `batch/v1-deploy-fix` by the other Manager. Take its merge into your Batch Branch when it lands on `main`.
- **Northflank:** the service `media-mcp` is paused, and no migration has run yet. `v1.0.1`'s Release runs the first one.
- **Other sessions you do not manage:** the other Manager (`v1-deploy-fix` and the close-out of `v1-shared-service`), its Release Engineer, a Raspberry Pi setup session and a book consolidation session that the owner drives. Do not report to the other Manager. It closes its batches and archives itself.

## Exact next action

Delete this note in a records-only pull request into `main` and merge it yourself (point 2). Then Planning: label the drafts, cut the Batch Branch, and start the Product Analyst.
