# jz-way digest: what we know

Written 13 December 2026, from the jz-hub archive.

Every source path below is relative to `jz-hub: archive/2026-12/`.
"Owner, after the archive" marks a decision the owner took after the archive was written; it has no file.
Where sources disagree, the later one wins: the 13 December records over the book (10 December) and Factory V0 (early December).

## 1. What jz-way is

jz-way is the owner's way of working with coding agents.
It is written so that a person in Claude Code and the unattended factory (`jz-factory`) can both run it.
It holds four parts, and no factory code.
The factory never knows jz-way; jz-way may read the factory's contract to fit it (owner, after the archive).
The idea comes from the 13 December split into "the way of working" and "the factory" (`01-direction/factory-mastra-direction-2026-12-13.md#decided-by-the-owner`, decision 1).
An earlier record on the same day named the owner's package "The JZ Way" (`01-direction/factory-direction-2026-12-13.md#decided-by-the-owner`, decision 3).

| Part | What it is | Example |
|---|---|---|
| Playbooks | How to do one thing; mostly single skills from public collections, pinned | debug a bug, review a change, ship |
| Workflows | A sequence of playbooks per kind of work | feature, bug, enhancement |
| Golden paths | The stack, infrastructure and opinions the skills lack, plugged in without coupling | Next.js + Hono, GitHub flow, flags, versioning |
| Conventions | How a product organises its code and its work | the `.work/` folder idea, file layout |

## 2. Decisions so far

| Decision | Source |
|---|---|
| Two parts: the way of working (playbooks plus golden path) and the factory that runs them unattended | `01-direction/factory-mastra-direction-2026-12-13.md#decided-by-the-owner` (1) |
| The factory runs Mastra workflows; a fresh agent per Step; agents are unmodified `claude -p` / `codex exec` on subscriptions | same, (2) to (4) |
| Containers are stateless: an agent reads its context from the repository and writes results back in Git | same, (5) |
| Product repositories are private, on GitHub Pro, which protects `main` | same, (6) |
| Every ship bumps the version and writes the changelog, with semantic versioning through a release tool (Changesets or release-please; to be chosen) | same, (7); owner, after the archive |
| The `.work/` idea agreed, details later (folder per kind, per item, per task; status in front matter) | same, (8) |
| Playbooks, workflows, golden paths and conventions live in jz-way, a separate repository | Owner, after the archive |
| Workflow files and context layers live in each product under `.jz-factory/`, copied from jz-way at a pinned version; agents read them, never change them; the copy mechanism is open | Owner, after the archive |
| The factory's agent-run block takes four inputs: a playbook (skill), named context layers, input files, a result contract | Owner, after the archive |
| The work-organisation convention (`.work/`, Backlog.md or other) is one context layer; the factory does not know it; triggers are generic file patterns the product config fills in | Owner, after the archive |
| Take single skills, pinned, never whole plugins | Owner, after the archive; recommended in `02-research/ways-of-working-research-2026-12-13.md#mixing-collections` |
| Planning uses Matt Pocock's Wayfinder on GitHub Issues; jz-way's plan is its own map | Owner, after the archive; idea in `01-direction/factory-direction-2026-12-13.md#for-the-roadmap-session` |

The 13 December direction overrides parts of the book: D2 and D41 (standing Manager and Team leads) give way to a fresh agent per Step, and D53 ("HQ alone guards `main`") to GitHub Pro's protection (`01-direction/factory-mastra-direction-2026-12-13.md#decided-by-the-owner`).
The factory core design, where "The JZ Way" was sketched as a package, is paused (`01-direction/factory-mastra-direction-2026-12-13.md#what-this-replaces`).

## 3. The skill collections

Source for this whole section: `02-research/ways-of-working-research-2026-12-13.md`.

| Collection | Shape | Coupling | Headless | Strongest at |
|---|---|---|---|---|
| Superpowers (obra) | One mandatory pipeline | High: `superpowers:` calls, shared plan ledger, bootstrap hook | After a plan is approved | systematic-debugging, verification-before-completion, subagent-driven-development |
| Addy Osmani agent-skills | DEFINE, PLAN, BUILD, VERIFY, REVIEW, SHIP | Low: file conventions (`SPEC.md`, `tasks/plan.md`) | Best documented: non-interactive fallbacks | Backbone; already closest to the golden path (trunk, flags, deployable `main`) |
| Matt Pocock skills | Composable toolbox | Low: bare-name Skill calls; needs a setup skill per repo | Grilling is human-only; implement is fine | Grilling, to-spec, to-tickets, implement, code-review, diagnosing-bugs, wayfinder |
| pstack (Cursor) | One router, 22 playbooks | High for playbooks, low for principles | Designed for it | Ideas: never-block-on-the-human, prove-it-works, PR and babysit playbooks; no Codex |
| gstack (Garry Tan) | Slash commands on a compiled runtime | High to its runtime: cannot be taken skill by skill | Fullest unattended contract (`GSTACK_RESULT` line, pending gates, time budget) | `/review` (only measured gain, at 3 to 9 times the cost), the `careful` destructive-command guard (98.1% recall) |

Facts that shape the picks:

- Two routers, or overlapping triggers (four TDD skills, three debug, three review), make the agent pick unpredictably; install at most one router (`#mixing-collections`).
- Name collisions: `test-driven-development` (Superpowers, Addy), `tdd` (Matt, pstack), `retro`, Matt's `code-review` against Claude Code's built-in (`#mixing-collections`, `#what-gstack-changes`).
- gstack cut its own debugging skill after an eval showed no gain, so the value of a debug skill should be measured, not assumed (`#what-gstack-changes`).
- gstack's `docs/unattended.md` is the best reference for the factory's contract with an agent, even with no gstack skill installed (`#what-gstack-changes`).
- The owner's `skills-lock.json` today pins ten Addy skills at 0.6.18 and Matt's `wait-what` (`07-other/skills-lock.json`).

**The recommendation (a recommendation; the owner has not decided):** Addy as the backbone, Matt for interviewing, tickets and review, Superpowers for debugging and verification, ideas (not installs) from pstack, gstack's guard on the factory, and gstack `/review` as a trial against Matt's (`#recommendation`, `#what-gstack-changes`; restated as "recommended, not yet decided" in `01-direction/factory-mastra-direction-2026-12-13.md#recommended-not-yet-decided`).

The recommended sequences, compressed (`#recommendation`):

| Work | Sequence |
|---|---|
| Greenfield | grill-with-docs (Matt) or interview-me (Addy) → spec-driven-development → constraint-driven-development + ci-cd-and-automation → planning-and-task-breakdown → incremental-implementation + test-driven-development → code-review (Matt) or code-review-and-quality (Addy) → own ship |
| Brownfield | context-engineering + source-driven-development (Addy) → improve-codebase-architecture or domain-modeling (Matt) → Addy's adoption guide, verification first → the feature sequence |
| Bug | systematic-debugging (Superpowers) or diagnosing-bugs (Matt), choose one → regression test via test-driven-development → verification-before-completion → code-review → own ship |
| Feature | grilling (human only; skipped headless) → to-spec → to-tickets or Addy's planning → implement (Matt) or `/build auto` (Addy) → code-review → shipping-and-launch (flag lifecycle) → own ship, modelled on pstack's opening-a-pr and babysit |

For unattended runs: start at the ticket, never run grilling or brainstorming headless, and avoid Superpowers' plan and finish menus (`#recommendation`).
The research called the own ship skill `gp-ship` and the golden path one `golden-path` reference skill; the owner's later context-layer decision (section 6) may replace that shape.
The research assumed Backlog.md as the tracker; the `.work/` idea and the "one context layer" decision came later and win.

## 4. What the book and Factory V0 designed that is worth keeping

Factory V0 was the prose-only factory really used in Media MCP; the book (D1 to D64) was never built (`01-direction/factory-direction-2026-12-13.md#decided-by-the-owner`, decision 1).
These are its ideas that can become playbook or workflow content:

| Idea | Source |
|---|---|
| Blind Tester: writes tests from the contract or criteria, never sees the code, shows each test fails first | `04-factory-v0/roles/tester.md`; `03-book/13-roles.md` |
| Referee: joins code and tests, runs them, names whose side a failure is on, fixes neither, never quotes a test to the Implementer | `04-factory-v0/roles/referee.md` |
| Fresh Reviewer per Round: never reused, never edits; its brief holds no opinion, no "already checked", no hoped-for verdict | `04-factory-v0/roles/reviewer.md#how-a-reviewer-is-briefed` |
| Manager examining: checks evidence against the final diff and CI's result, not against the report; "a report is a claim" | `03-book/15-delivery-flow.md#how-it-works`; `04-factory-v0/phases/delivery.md` (five rules) |
| Contract First as the one Task Way: contract, contract examination, blind tests, code, refereeing; chosen over Test First because autonomy outweighs tokens | `03-book/decisions.md` (D40); `03-book/15-delivery-flow.md#how-it-works` |
| Way Signals that set a Task's strictness (interface change, auth or money, boundary error → Contract First) | `04-factory-v0/phases/delivery.md#task-way-choice` |
| Every check records each finding and closes with its count, zero included | `03-book/decisions.md` (D21); `03-book/15-delivery-flow.md#how-it-works` |
| Loops with limits: 3 red Refereeing Rounds; review Rounds capped by Rigor; at the limit a named decider, not an endless loop | `03-book/decisions.md` (D58); `03-book/15-delivery-flow.md#how-it-works` |
| Rigor (light, standard, strict) sets the review Round limit 1, 2 or 3; Ambition sets interview depth | `03-book/08-lifecycle.md#how-it-works` |
| The six Init Questions (name, ambition, rigor, technical level, autonomy, budget cap) as context for every agent | `03-book/08-lifecycle.md#how-it-works`; D42 |
| Interview with a completeness loop ("what else must be true"), bounded by the golden path's provider slots | `03-book/08-lifecycle.md#the-interview` |
| Owner Setup List up front, verified; walking skeleton deployed first | `03-book/08-lifecycle.md#the-setup-list`; `03-book/11-phases.md` |
| Product Questions get a logged default; only Blocker Decisions wait for the owner | `03-book/08-lifecycle.md#sittings-and-questions` |
| Phases and Stages: Discovery, Planning, Delivery (Plan, Build, Harden, Review, Close), Release | `03-book/11-phases.md`, `03-book/15-delivery-flow.md`, `03-book/16-other-phases-flow.md` |
| Planning Paths by kind of work: feature, enhancement, performance, spec correction, bug (bug skips the interview) | `04-factory-v0/phases/planning.md#planning-path-selection` |
| Every element has Purpose, Accepts, Produces, Run by, Done when (checkable), Skills; it must run without its skill | `04-factory-v0/templates/process-element-template.md` |
| At most one skill per Step; work needing two skills is two Steps | `04-factory-v0/templates/step-template.md#skills`; `03-book/14-know-how.md` |
| Never edit an installed skill; adapt it as an Overlay Skill under a new name that names its base and version | `04-factory-v0/templates/step-template.md#changing-or-adapting-a-skill` |
| Know-how in layers (protocol, playbook, skills, golden-path guides, project context) assembled into one context pack | `03-book/14-know-how.md#how-it-works` |
| Protocol (who, separations) apart from playbook (what, step by step) | `03-book/decisions.md` (D64) |
| Friction written down, not fixed mid-run; triaged later | `04-factory-v0/phases/delivery.md`; `03-book/11-phases.md` |
| Tunable values in one table per file, named, never repeated in prose | `04-factory-v0/writing-conventions.md#tunable-values-block` |
| Handoff Note at the branch root, deleted by the successor | `04-factory-v0/roles/team-lead.md` |
| Proof Walk: the real feature on the real local stack, once per criterion, as a re-runnable script | `04-factory-v0/GLOSSARY.md` |
| Behaviour Check: prove an instruction change on old and new sides, judged blind | `04-factory-v0/phases/delivery.md#behaviour-check` |
| Pre-launch checks prove the deploy's own operations, not only a connection | `05-friction-inbox/2026-12-11-connection-check-proves-connection-not-migration-rights.md` |

What was cut, and why:

- Polisher and tidy pass: tidying catches few defects (`03-book/13-roles.md`; D40).
- Scout: agents read the code themselves (D40).
- Release Engineer: the deploy is scripted on the golden path (`03-book/13-roles.md`; D44).
- Test First and Build then Test Ways, machine Cut Check, Map Check, Evaluation Cases, parallel Tasks: more than version 1 needed (`03-book/decisions.md`, D40).
- Rollback: roll forward while apps have no users (`03-book/16-other-phases-flow.md`).
- Standing roles and the mailbox: replaced by the engine and a fresh agent per Step (`01-direction/factory-mastra-direction-2026-12-13.md#what-mastra-replaces-in-the-book`).
- Factory V0's Pit Stop after every Milestone, with Repair inside the product run (`03-book/11-phases.md#what-changes-from-the-first-factory`).

Also in the archive: notes toward a book-writing playbook (write for a stranger, fresh reviewers against the source, a fact sheet of the running example, a friction section in every review) (`07-other/book-playbook-notes.md`).

## 5. The golden path so far

The book's stack, all for hosted web apps (`03-book/10-golden-path.md#how-it-works`):

| Slot | Choice |
|---|---|
| Language | TypeScript (strict), Node LTS, pnpm |
| Front end | Next.js App Router, as backend-for-frontend only (D13) |
| Service | Hono on Node, mounted in Next.js, typed `hono/client` (D13) |
| Shape | One package: `src/app`, `src/server`, `src/db`, `src/shared`; a lint rule that only the server touches the database (D60) |
| UI, validation | Tailwind + shadcn/ui; Zod |
| Data | Postgres on Neon; Drizzle; PGlite in tests |
| Auth | Better Auth, social sign-in only (D10) |
| Hosting | Vercel (D26) |
| LLM | Vercel AI SDK with OpenRouter |
| Tests, lint, CI | Vitest + Playwright; oxlint + Prettier; GitHub Actions with read-only permissions |

- The template is a fork of blur-stack (D60); aureo gives patterns (feature folders, one `AGENTS.md`, CI with frozen lockfile and `--ignore-scripts`); ibuiltthis is the Golden Example to benchmark against (D61) (`07-other/golden-path-repo-study-2026-12-10.md`).
- Each provider gets Provider Notes: setup, limits, quirks, what the walking skeleton checks (`03-book/10-golden-path.md`).
- D62: one folder per golden path with its own version and changelog; each project pins its path and version; steps call a command contract (`check`, `test`, `test:e2e`, `build`), never a tool directly. This is the book's version of the "slots" idea (`03-book/10-golden-path.md`).
- Provider slots bound the interview: a feature needing a missing slot goes to the brief's Out section (`03-book/08-lifecycle.md#the-interview`).

The owner's opinions:

- GitHub flow; a protected, always-deployable `main`; feature flags; versioning; infrastructure (`01-direction/factory-mastra-direction-2026-12-13.md#decided-by-the-owner`, decision 1).
- Every ship bumps the version and writes the changelog (decision 7). The research had listed gstack's version bump as a clash; the later decision wins.
- Agents never merge; the owner reviews and merges (`01-direction/factory-mastra-direction-2026-12-13.md#one-feature-start-to-finish`).
- Addy's skills already hold trunk-based work, short branches, flags over long-lived branches, changes of about 100 lines (`02-research/ways-of-working-research-2026-12-13.md#2-addy-osmanis-agent-skills-addyosmaniagent-skills`).
- No dependency install scripts except an allow list; refuse very fresh package versions (`03-book/10-golden-path.md`).

## 6. How jz-way must fit the factory, without coupling

- The agent-run block takes four inputs: a playbook (skill), named context layers, input files, a result contract (owner, after the archive).
- So every playbook states its result values: a fixed last line the flow branches on, modelled on gstack's `GSTACK_RESULT: skill=… status=complete|gate_pending|…` (`02-research/ways-of-working-research-2026-12-13.md#5-gstack-garrytangstack`).
- The book had the same idea: each Step's outcome values are in its brief, and the engine moves on from the outcome (D58; `03-book/12-states.md`).
- A Mastra flow branches on outcomes and counts loops: `.branch()`, `.dountil()` with a round limit, `suspend()` for approval (`01-direction/factory-mastra-direction-2026-12-13.md#a-playbook-as-a-mastra-workflow`).
- One skill per run matches the book's "one Step, at most one skill" (`03-book/14-know-how.md`).
- Context layers in `.jz-factory/`: workflows, golden path, conventions, how work is organised; copied at a pinned version; read-only to agents (owner, after the archive). The book pinned the same way, so a skill never changes under a running project (D52; `03-book/14-know-how.md`).
- The factory does not know the work convention; triggers are file patterns the product config fills in (owner, after the archive). The direction's example trigger is a pushed `.work/features/<item>/spec.md` with `status: ready` (`01-direction/factory-mastra-direction-2026-12-13.md#one-feature-start-to-finish`).
- Unattended runs need: approval steps as stops, clear inputs, checks a machine can trust, resilience (`01-direction/factory-mastra-direction-2026-12-13.md#recommended-not-yet-decided`).
- Playbooks must not ask questions headless: a run must end with a result value (blocked, gate pending), not a waiting question (`02-research/ways-of-working-research-2026-12-13.md#recommendation`).
- Safety (only the Git keeper pushes, no secrets in agents, agents cannot change CI) is enforced by the factory, never by playbooks (D64; `01-direction/factory-mastra-direction-2026-12-13.md#what-mastra-replaces-in-the-book`).

## 7. Lessons from real use (Factory V0 friction)

All under `05-friction-inbox/`.

| Lesson for playbooks and conventions | Source |
|---|---|
| Review loops do not converge when fixes add new rules; weigh such fixes against the order first, and have the author check each fix before the next pass | `2026-12-10-form-check-fixes-open-new-findings-to-the-pass-limit.md` |
| Review a large change in parts, each with its own limit | `2026-12-06-form-check-of-a-large-change-took-nine-rounds.md` |
| A round limit must name who decides by what is still open; do not send a cheap decision to the owner | `2026-12-07-approval-round-limit-sends-a-cheap-decision-to-the-owner.md` |
| Blind agents need their own scratch folders; an agent reads no scratch file it did not create (the Team lead too) | `2026-12-07-blind-engineers-share-one-scratch-folder.md`; `2026-12-09-team-lead-scratch-notes-not-covered.md` |
| Rules agents keep breaking (editing with Python or sed) need a tool guard, not more prose | `2026-12-10-implementer-edited-source-with-a-python-script.md`; `2026-12-11-team-lead-edited-a-record-with-a-python-replace.md` |
| Allow a checked mechanical move (copy, then byte compare) beside the edit-only rule | `2026-12-09-edit-only-rule-blocks-mechanical-file-moves.md` |
| Never run a bare `npx <tool>`; briefs give exact commands | `2026-12-09-bare-npx-fetched-an-unrelated-package.md`; `2026-12-11-agents-still-run-pnpm-and-vitest-through-npx.md` |
| Adding a skill with an unpinned tool rewrote `skills-lock.json`; pin the installer and check the lock | `2026-12-07-adding-a-skill-rewrites-skills-lock.md` |
| A skills copy that merges leaves stale files; replace, do not merge | `2026-12-10-skills-copy-step-leaves-stale-files.md` |
| Instructions must not assume one shell or OS (PowerShell vs Bash) | `2026-12-06-claude-md-assumes-powershell.md`; `2026-12-09-reviewer-mutation-steps-are-powershell-only.md` |
| Rules in `CLAUDE.md` do not reach Codex; put shared rules where every harness reads them | `2026-12-11-codex-team-lead-does-not-see-the-editing-rule.md` |
| A playbook must not ask for evidence that a later step writes | `2026-12-11-reviewer-compares-with-evidence-not-yet-written.md` |
| The approved contract must be in the commit the blind worktrees start from | `2026-12-10-task-contract-not-in-the-tasks-starting-commit.md` |
| A Task that adds a separable part gets its own test file | `2026-12-09-one-test-file-per-script-grows-past-reading.md` |
| Give a reference that shows a proof able to fail | `2026-12-11-no-reference-proof-walk-shows-its-proofs-able-to-fail.md` |
| Pre-launch checks prove the deploy's operations and each right a token needs | `2026-12-11-connection-check-proves-connection-not-migration-rights.md`; `2026-12-11-operator-role-lacked-a-right-the-owner-rule-names.md` |
| Close records before merge; order matters in the ship step | `2026-12-11-manager-merged-before-close-records.md` |
| Planning needs a path for an already approved spec; ask only what it leaves open | `2026-12-06-no-planning-path-for-an-already-approved-spec.md` |
| An urgent bug must not wait for process housekeeping | `2026-12-11-urgent-bug-batch-waits-for-a-catch-up-pit-stop.md` |
| Release must not assume a deploy target exists | `2026-12-06-release-assumes-a-deploy-target-exists.md` |
| Agents ask for what is pre-approved; write pre-approvals where the harness enforces them | `2026-12-04-codex-asks-for-what-is-pre-approved.md`; `2026-12-06-session-safety-check-refuses-pre-approved-records-merge.md` |
| A Codex Plus window lasts minutes for a multi-agent task | `2026-12-04-codex-plus-allowance-runs-out-in-minutes.md` |
| Cloud sessions cannot tag, set secrets or merge to `main`; plan owner steps into one sitting | `2026-12-11-cloud-sessions-cannot-tag-set-secrets-or-merge-to-main.md` |
| A link check for docs belongs in the repository and CI | `2026-12-06-no-committed-link-check-for-docs.md` |
| A protected `main` needs a guard against merging work branches by mistake | `2026-12-07-batch-branch-merged-into-main-during-planning.md` |

## 8. How the owner wants agents to talk to him

Source: `07-other/OWNER-PREFERENCES.md`. It was written for Factory V0's Manager; every jz-way playbook that talks to the owner follows its intent.

- Reads like code: one statement per line, no paragraphs.
- A dashboard, not a letter: emoji section headers, tables for anything compared or counted, lists for steps.
- Signal, not narration: where it stands, what to decide, what to watch; details go in the PR or a file, linked.
- One thing to notice in `***bold italic***`, sparingly. Say it once. One subject per reply.
- Response Layout: core parts ❓ Decision needed, ⚠️ Watch out, 🔄 Now, ➡️ Next in every reply (empty ones show `- 🟢 **Nothing here right now.** 🟢`); optional 📊 Progress, 🔍 Review, 📨 Who was told, ℹ️ Good to know.
- ➡️ Next is split by who acts; the owner's steps under `🙋 **You 🚨:**`, each between 🟡 circles; PRs as links.
- A decision: a header, the problem in two or three lines, an options table with ⭐ on the recommendation, one answer line (`👉 ***Reply A or B.***`), one decision per reply; a plain "yes" accepts the recommendation.
- Ask the owner only for what agents cannot control (account, payment, secret, device) or what is very hard to reverse (about 5+ frontier-agent hours); decide the rest and log it.
- Hand-holding: walk him to the exact spot; never ask for a secret in chat (prepare the ignored file and open it); open images in the native app; explain complex things with a small interactive HTML page.
- Background work: say what, how long, which model.
- Be a co-founder: an honest opinion, disagreement with a reason, a recommendation rather than a menu (also `07-other/book-playbook-notes.md#8-working-with-the-owner-a-profile-not-a-preference`).
- He says he is not good at putting abstract ideas into words: restate his intent in numbered points and confirm (`07-other/book-playbook-notes.md#8-working-with-the-owner-a-profile-not-a-preference`).
- "Git is the archive": keep the repository tidy, update or delete stale files.

## 9. Testing playbooks later: Agent Exams

Agent Exams is a draft design for examining four subjects apart: a knowledge base, agents (model and effort), protocols and playbooks, so a wrong result points at its cause (`06-agent-exams/README.md`).
It runs agents in their own harness, on subscriptions, with exam questions in a JSON schema, traps such as false premises and unanswerable questions, and a held-out set in a private repository.
Its playbook round gives the agent a faked state and checks what it does, which fits testing jz-way's playbooks against their result values.
Factory V0's Behaviour Check (old side against new side, judged blind) is the hands-on prior art (`04-factory-v0/phases/delivery.md#behaviour-check`).

## 10. Open questions

- Which skills each playbook takes: the recommendation in section 3 is not yet the owner's decision (`01-direction/factory-mastra-direction-2026-12-13.md#open-questions`).
- Whether to trial gstack `/review`, and how to measure any skill before adopting it.
- How playbooks decouple from the golden path: "slots" filled by the golden path is a first idea, echoing provider slots and D62's command contract (owner, after the archive).
- How `.jz-factory/` is copied from jz-way at a pinned version, and how it is upgraded (owner, after the archive).
- The release tool: Changesets or release-please.
- The `.work/` details: names, IDs, front-matter fields, a small CLI (`01-direction/factory-mastra-direction-2026-12-13.md#open-questions`); or another convention as the work layer.
- Which of the book's roles and separations (blind Tester, Referee, fresh Reviewer, examination) become playbooks, and at what cost per run.
- How Rigor or another setting chooses loop limits per product.
- How a playbook is written so a person in Claude Code and the factory both run it (interactive steps vs result values).
- How shared rules reach both Claude Code and Codex.
- Brownfield onboarding: no collection covers it well (`02-research/ways-of-working-research-2026-12-13.md#what-gstack-changes`).
- Unverified: Superpowers under `codex exec`; whether Matt's tdd drops refactoring (`02-research/ways-of-working-research-2026-12-13.md#not-verified`).
