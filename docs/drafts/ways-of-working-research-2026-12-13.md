# Skill collections for a personal way of working: research

Research done on 13 December 2026 by a research agent of the factory design session, for the owner. Nothing here is a rule. It compares four public skill collections to pick skills and a flow for the owner's own playbooks (greenfield, brownfield, bug, feature) and the golden path on top of them.

**Method.** All four repositories were cloned and their READMEs, SKILL.md files, manifests and latest commits read. Star counts come from shields.io, because the GitHub API was blocked in that session. All four URLs are correct; pstack lives at `cursor/plugins/pstack`, and Claude Code installs a generated copy from `cursor/plugins/harness/pstack`.

**Context from this repository.** `skills-lock.json` already pins over 10 of Addy Osmani's skills at `0.6.18` (using-agent-skills, interview-me, spec-driven-development, planning-and-task-breakdown, incremental-implementation, tdd, code-review-and-quality, shipping-and-launch and others), and `tasks/plan.md` is Addy's default file. So Addy is the owner's base today; the latest release is 0.6.19.

## 1. Superpowers ([obra/superpowers](https://github.com/obra/superpowers))

- **Flow** (README, "Basic Workflow"): brainstorming → writing-plans → using-git-worktrees → subagent-driven-development or executing-plans → test-driven-development (during implementation) → requesting-code-review → finishing-a-development-branch. The README calls them "Mandatory workflows, not suggestions."
- **Coupling: the tightest of the four.** Skills call each other as `superpowers:<name>` and mark some as "REQUIRED SUB-SKILL":
  - brainstorming → writing-plans;
  - plans → subagent-driven-development or executing-plans;
  - executing-plans → test-driven-development, systematic-debugging, verification-before-completion, finishing-a-development-branch;
  - the executors share a plan "workspace + ledger".

  systematic-debugging, test-driven-development, verification-before-completion and receiving-code-review work alone; the plan and execute skills do not.
- **Skills (15):**
  - Design: brainstorming (Socratic questions; writes the spec to `docs/superpowers/specs/YYYY-MM-DD-<topic>-design.md`).
  - Planning: writing-plans (writes `docs/superpowers/plans/YYYY-MM-DD-<feature>.md` with checkbox tasks).
  - Implementation:
    - subagent-driven-development: a fresh subagent per task, then a task review;
    - executing-plans: inline, with one final review;
    - dispatching-parallel-agents;
    - using-git-worktrees;
    - test-driven-development: strict red-green ("Write code before the test? Delete it.").
  - Review: requesting-code-review, receiving-code-review.
  - Debugging: systematic-debugging (4 phases), verification-before-completion.
  - Shipping: finishing-a-development-branch (a merge / PR / keep menu, and worktree cleanup).
  - Meta:
    - using-superpowers: a bootstrap injected by a SessionStart hook; a skill must be invoked before any reply;
    - writing-skills;
    - diagnosing-superpowers.
- **Harnesses:**
  - Claude Code: official marketplace, `superpowers@claude-plugins-official`.
  - Codex app and CLI: official Codex plugin marketplace.
  - Cursor: `/add-plugin superpowers`.
  - Also Copilot CLI, Gemini, OpenCode, Devin, Factory Droid, Antigravity, Grok, Kimi, Pi, Qwen, Hermes and Muse. The broadest support of the four.
- **Clashes with the golden path:**
  - Its own spec and plan locations and format (`docs/superpowers/...`), not Backlog.md.
  - A worktree per plan.
  - From v7.1 it creates a new branch when run from `main`. That fits a protected `main`.
  - The finishing menu offers a local merge into the base branch, which conflicts with "everything through a pull request".
  - It deletes code written before its test.
  - Its always-on bootstrap hook competes with any other router.
- **Unattended: partly.**
  - It is built for long autonomous execution once a plan is approved ("autonomous for a couple hours").
  - brainstorming and writing-plans stop for approval ("Which execution approach would you prefer?").
  - finishing-a-development-branch handles non-interactive runs explicitly: with no answer, it keeps the files and ends the turn with the question.
  - So headless use needs a pre-approved plan, or an override in the instruction file.
- **License, activity, maturity:** MIT. 337k stars. Last commit 2026-12-11, release v7.1.0. Very mature, with frequent releases and evals in a separate repository. Mostly does not accept new-skill contributions.

## 2. Addy Osmani's agent-skills ([addyosmani/agent-skills](https://github.com/addyosmani/agent-skills))

- **Flow:** DEFINE → PLAN → BUILD → VERIFY → REVIEW → SHIP.
  - Commands: `/spec`, `/plan`, `/build` (`/build auto` runs the whole approved plan in one pass), `/test`, `/review`, `/ship`.
  - Extras: `/constraints`, `/code-simplify`, `/webperf`, `/a11y`.
  - The router meta-skill, using-agent-skills, is shipped, but its SessionStart hook is deliberately not wired in Claude Code or Codex.
- **Coupling: loose.** Skills stand alone. The soft links are file conventions: `SPEC.md`, then `tasks/plan.md` and `tasks/todo.md`. `/build` expects those files.
- **Skills (26):**
  - Define:
    - interview-me (one question at a time);
    - idea-refine;
    - spec-driven-development (writes a PRD to `SPEC.md`);
    - constraint-driven-development (writes `CONSTRAINTS.md`).
  - Plan: planning-and-task-breakdown.
    - Writes `tasks/plan.md` and `tasks/todo.md`.
    - If AGENTS.md or CLAUDE.md names an external tracker, it creates tracker items instead. That is a direct hook for Backlog.md.
  - Build:
    - incremental-implementation (vertical slices, feature flags);
    - test-driven-development (test pyramid);
    - context-engineering, source-driven-development, doubt-driven-development;
    - frontend-ui-engineering, api-and-interface-design.
  - Verify: browser-testing-with-devtools, debugging-and-error-recovery.
  - Review: code-review-and-quality (5 axes), code-simplification, security-and-hardening, performance-optimization, accessibility-engineering.
  - Ship:
    - git-workflow-and-versioning, ci-cd-and-automation, deprecation-and-migration;
    - documentation-and-adrs, observability-and-instrumentation;
    - shipping-and-launch (feature-flag lifecycle, staged rollout, rollback).
  - Also: 5 reviewer personas in `agents/`, and 7 reference checklists, including a Definition of Done.
- **Harnesses:**
  - Claude Code: `/plugin install agent-skills@addy-agent-skills`.
  - Codex: `codex plugin add`.
  - Any agent: `npx skills add addyosmani/agent-skills [--skill x]`.
  - Also Gemini, Antigravity, Copilot, Cursor (by copying into `.cursor/skills` by hand), OpenCode, Windsurf, Kiro and Command Code.
- **Clashes with the golden path: few, and it mostly agrees.**
  - It already holds:
    - trunk-based development;
    - an always-deployable `main`;
    - branches of 1 to 3 days;
    - feature flags over long-lived branches;
    - changes of about 100 lines.
  - Plan and todo files default to `tasks/*`. That is fine, or AGENTS.md can redirect them to Backlog.md.
  - Its test pyramid is 80/15/5.
- **Unattended: the best documented of the four.**
  - interview-me and constraint-driven-development say explicitly not to run in CI, in `/loop` or in autonomous runs. There, they apply a floor and flag a blocker instead.
  - doubt-driven-development skips its cross-model check and announces the skip.
  - `/build auto` needs one approval.
- **License, activity, maturity:** MIT. 124k stars. Last commit 2026-12-02, v0.6.19. Pre-1.0 but steady. Routing and behaviour evals run in CI. Accepts community contributions.

## 3. Matt Pocock's skills ([mattpocock/skills](https://github.com/mattpocock/skills))

- **Every skill the owner recalled exists:**
  - The grill: `grill-me`, `grill-with-docs`, and the shared primitive `grilling`.
  - Tickets: `to-tickets`, with `to-spec` before it.
  - Implementation: `implement`, and `implement-spec` (a whole spec on an integration branch, with parallel subagents).
  - Review: `code-review`, on two axes, Standards and Spec.
  - Big projects: `wayfinder`, a map of decision tickets on the tracker.
- **Flow** (not presented as one pipeline): grill-with-docs → to-spec → to-tickets → implement or implement-spec (which drive tdd, then code-review) → pr. wayfinder sits in front for work too large for one session; `ask-matt` routes between them.
- **Coupling: low, by design.**
  - User-invoked skills orchestrate (they have `disable-model-invocation: true`); model-invoked skills hold the discipline.
  - Skills call each other by bare name through the Skill tool. For example, implement calls "tdd" and "code-review".
  - The engineering skills need `/setup-matt-pocock-skills` once per repository. It writes `docs/agents/issue-tracker.md`.
- **Skills** (engineering and productivity, plus 9 in progress, 4 frozen misc, and some deprecated):
  - Design: grill-with-docs, grill-me, grilling, domain-modeling (`GLOSSARY.md`, ADRs), codebase-design, prototype, research, to-questionnaire.
  - Planning: to-spec, to-tickets, wayfinder, triage.
  - Implementation: implement, implement-spec, tdd (vertical-slice tracer bullets).
  - Review: code-review.
  - Debugging: diagnosing-bugs (feedback loop → minimise → hypothesise → instrument → fix → regression test).
  - Shipping: pr (a body template with the evidence and a one-way or two-way door call).
  - Learning: retro, handoff, improve-codebase-architecture.
  - Other: wizard, teach, wait-what, writing-for-agents.
    - Also an in-progress `software-factory` skill: a shared vocabulary for designing a factory, relevant to the owner's later plans.
- **Harnesses:**
  - Claude Code: `claude plugin install mattpocock-skills@claude-plugins-official`.
  - Codex: the plugin marketplace.
  - Copilot and Gemini.
  - Cursor and others: `npx skills add`; a single skill can be pinned to a full SHA with `--copy`.
  - The README warns against installing both the plugin and the skills.sh copies, or every skill appears twice.
- **Clashes with the golden path:**
  - Issue trackers: first-class support covers only GitHub, GitLab and local Markdown (`.scratch/`).
    - Backlog.md goes through the "Other" option, as a prose description in `docs/agents/issue-tracker.md`.
    - `.out-of-scope/mainstream-issue-trackers-only.md` says no further backends will be added.
  - Branches:
    - implement commits to the current branch;
    - implement-spec uses an integration branch plus a worktree per ticket.
  - Docs layout: its `GLOSSARY.md` and ADR conventions may clash with the owner's.
  - Naming: it will not rename skills to avoid collisions in a harness. It suggests `disableBundledSkills`, or namespaced names.
- **Unattended: the weakest of the four at the front of the flow.**
  - Grilling is an interactive human interview by design, asked in plain chat. The repository rejects routing it through `AskUserQuestion` (`.out-of-scope/native-question-tool.md`).
  - implement, implement-spec, code-review and tdd can run headless once tickets exist.
- **License, activity, maturity:** MIT. 346k stars. Last commit 2026-12-13, v1.3.2. Highly active. Curated by one author: no new skills accepted, and no evals in the repository.

## 4. pstack ([cursor/plugins/pstack](https://github.com/cursor/plugins/tree/main/pstack), by poteto)

- **Flow:** one entry point, `/poteto-mode`. It matches the task to one of 22 playbooks, copies the steps into a todo list, and calls other skills as needed.
  - The playbooks:
    - investigation, bug fix, perf, hillclimb;
    - runtime and trace forensics;
    - feature, refactoring, prototype, visual parity;
    - authoring a skill, eval;
    - babysit, shipping;
    - autonomous run, autopilot-full, autopilot-stack;
    - session pickup, pause safely, multi-phase plan, worktree cleanup.
  - "Opening a PR" is "invoked at the end of every other playbook".
- **What the owner recalled, checked:**
  - Opening a PR, babysit, multi-phase plan and autopilot are playbooks inside poteto-mode, not standalone skills.
  - `reflect` is a standalone skill.
  - There are 24 principle skills.
- **Coupling:**
  - The playbooks are tightly bound to poteto-mode, the `poteto-agent` subagent and setup-pstack's model rule.
  - The principle skills and the utility skills (`tdd`, `interrogate`, `blast-radius`, `why`, `how`, `reflect`, `correct`, `no-prose`) can be taken alone.
- **Skills (about 60):**
  - Design: architect, reframe, sharpen, in-your-own-words, how, why, recall, statechart.
  - Planning: the multi-phase-plan playbook. The README says "i don't believe in planning… the best spec is code."
  - Implementation:
    - tdd, arena, swarm, figure-it-out;
    - typescript-best-practices;
    - create- and maintain-verification-skill, and the formal-verification variants.
  - Review:
    - interrogate (multi-model; keeps only findings a run proves);
    - blast-radius;
    - no-comments, with the Comment Sicko agent;
    - unslop, benchmark-checklist.
  - Shipping: the opening-a-pr, babysit, shipping, autopilot-full and autopilot-stack playbooks.
  - Learning:
    - reflect, correct;
    - automate-me (drafts your own `<name>-mode` skill);
    - no-prose, show-me-your-work, teach, ketchup.
  - Principles: laziness-protocol, prove-it-works, fix-root-causes, test-behavior-not-implementation, never-block-on-the-human, sequence-verifiable-units, and others.
- **Harnesses:**
  - Cursor: `/add-plugin pstack`. This is its native home.
  - Claude Code: `/plugin marketplace add cursor/plugins`, then `/plugin install pstack@cursor-plugins`.
    - It works through an adapter that maps Cursor's tool names (`docs/harness/claude-code.md`).
    - Cursor-only steps, such as bugbot, are skipped.
  - Codex: not supported. Unverified: there is no mention of Codex in pstack.
- **Clashes with the golden path:**
  - Pull requests:
    - conventional-commits PR titles;
    - stacked PRs;
    - shipping lands stacks bottom-up, through GitHub or Cursor's "origin".
  - Opinionated model routing, defaulting to Opus and Fable.
  - Its own todo list, not Backlog.md.
  - An anti-planning stance.
  - Some skills point to cursor-team-kit (deslop, control-ui).
- **Unattended: the strongest by philosophy.**
  - The never-block-on-the-human principle: proceed, and confirm only irreversible actions.
  - The autonomous-run and autopilot playbooks.
  - The adapter covers `claude -p` explicitly ("In `-p` mode [AskUserQuestion] is absent, so ask in plain text").
  - The benny automation pack is Cursor-only.
- **License, activity, maturity:** MIT. The parent repository cursor/plugins has 24k stars (there is no per-plugin count). Last pstack commit 2026-12-03, v0.15.51. Fast-moving, in a single-author style.

## Comparison

| | Superpowers | Addy agent-skills | Matt Pocock | pstack |
|---|---|---|---|---|
| Shape | One mandatory pipeline | Lifecycle phases plus commands | Composable toolbox | One router skill with 22 playbooks |
| Coupling | High (`superpowers:` references, shared plan ledger) | Low (file conventions) | Low (bare-name Skill calls; a setup skill is needed) | High for playbooks, low for principles |
| Interview | brainstorming | interview-me, idea-refine | The grilling family (the best of the four) | in-your-own-words, reframe |
| Plan and tickets | writing-plans (its own format) | planning-and-task-breakdown (supports an external tracker) | to-spec, to-tickets, wayfinder | multi-phase-plan (de-emphasised) |
| Implement | subagent-driven-development (the best of the four) | incremental-implementation, `/build auto` | implement, implement-spec | Feature playbook, arena, swarm |
| Review | requesting- and receiving-code-review | code-review-and-quality, plus personas | code-review (Standards and Spec) | interrogate (multi-model) |
| Debug | systematic-debugging | debugging-and-error-recovery | diagnosing-bugs | Bug-fix playbook, fix-root-causes |
| Ship and PR | finishing-a-development-branch | git-workflow, ci-cd, shipping-and-launch (flags, rollout) | pr (the body only) | opening-a-pr, babysit, shipping, autopilot |
| Learn | writing-skills, diagnosing-superpowers | – | retro, handoff | reflect, correct, automate-me |
| Harnesses | The widest (Claude Code, Codex, Cursor, and 10 more) | Wide (Claude Code, Codex, Cursor by hand, and 7 more) | Claude Code, Codex, Copilot, Gemini, others through skills.sh | Cursor native; Claude Code through an adapter; no Codex |
| Headless | After the plan is approved | Documented non-interactive fallbacks | Grilling is human-only; implement is fine | Designed for it |
| Fit with the golden path | Its own docs paths, worktrees, a local-merge option | The closest (trunk, flags, deployable `main`) | The tracker's "Other" field for Backlog.md | Conventional commits, stacks, model routing |
| License · stars · last commit | MIT · 337k · 2026-12-11 | MIT · 124k · 2026-12-02 | MIT · 346k · 2026-12-13 | MIT · 24k (the whole repository) · 2026-12-03 |

## Mixing collections

- **Name collisions:**
  - `test-driven-development` is in both Superpowers and Addy.
  - `tdd` is in both Matt and pstack.
  - `teach` is in both Matt and pstack.
  - Matt's `code-review` collides with Claude Code's built-in one. Addy's `/review` command is namespaced as `/agent-skills:review`.
  - With skills.sh copies, the last install wins on a shared folder name. Plugins stay namespaced, but bare-name calls between skills (Matt's "Skill tool with tdd") can resolve to another collection's skill.
- **Two routers:** `using-superpowers` (injected by a hook, "before ANY response"), `using-agent-skills`, `ask-matt` and `poteto-mode` each assume they own routing. Install at most one router.
- **Overlapping triggers:** four TDD skills, three debugging skills and three review skills, all model-invoked, with near-identical descriptions. The agent picks one unpredictably.
- **Competing artifact locations:** `docs/superpowers/plans`, `tasks/plan.md`, `docs/agents/issue-tracker.md` with `GLOSSARY.md`, and pstack's todo list, all next to Backlog.md.
- **Recommended composition:** keep doing what this repository already does.
  - Vendor pinned copies with `npx skills@<exact> add <src> --skill <name>`, pinned in `skills-lock.json` to a release tag or a full SHA (Matt's README shows the SHA form).
  - Take single skills, never whole plugins, so no extra routers or hooks come along.
  - Add one plugin or skill folder of the owner's own, for example `golden-path/`, holding:
    - the router or playbook skills;
    - the golden-path reference;
    - thin wrappers where an upstream skill's output format must change (for example, tickets go to Backlog.md).
  - Rename colliding skills in the copies (their `name:` field).
  - Forking a whole collection is worth it only for Superpowers, and only if its whole pipeline is adopted.

## Recommendation

- **Addy as the backbone.** It is already installed, the closest to the golden path, and explicit about headless runs.
- **Graft Matt** for interviewing, tickets and review.
- **Graft Superpowers** for debugging and verification.
- **Borrow ideas, not installs, from pstack.**
  - Its PR, babysit and autopilot playbooks, and its never-block-on-the-human and prove-it-works principles, are the model for the owner's own ship and factory skills.
  - It is Cursor-first and has no Codex support.

| Playbook | Sequence (collection) | Where the golden path plugs in |
|---|---|---|
| Greenfield | 1. grill-with-docs (Matt) or interview-me (Addy)<br>2. spec-driven-development (Addy)<br>3. constraint-driven-development and ci-cd-and-automation (Addy)<br>4. planning-and-task-breakdown (Addy), with tasks going to Backlog.md<br>5. incremental-implementation and test-driven-development (Addy)<br>6. code-review (Matt) or code-review-and-quality (Addy)<br>7. an own `gp-ship` | The spec step reads the stack and infrastructure choices. The constraints step writes CI, the protected `main` and flags. The planning step reads the Backlog.md rule |
| Brownfield | 1. context-engineering and source-driven-development (Addy)<br>2. improve-codebase-architecture or domain-modeling (Matt)<br>3. Addy's adoption guide, verification first<br>4. then the feature playbook | The context step loads the golden path as the target state; constraints are added gradually |
| Bug | 1. systematic-debugging (Superpowers) or diagnosing-bugs (Matt): choose one<br>2. a regression test through test-driven-development (Addy)<br>3. verification-before-completion (Superpowers)<br>4. code-review<br>5. `gp-ship` | The ship step only: branch naming, a PR through a protected `main`, hotfix or flag-kill rules |
| Feature | 1. grilling (Matt; human-only, so skipped headless)<br>2. to-spec<br>3. to-tickets, with Backlog.md as the "Other" tracker, or Addy's planning with Backlog.md named in AGENTS.md<br>4. implement (Matt) or `/build auto` (Addy)<br>5. code-review (Matt)<br>6. shipping-and-launch (Addy, the flag lifecycle)<br>7. `gp-ship`, modelled on pstack's opening-a-pr and babysit | The ticket step (Backlog.md format, acceptance criteria), the implement step (flag-wrapped by default) and the ship step (PR, CI, deploy) |

- **The golden path is one reference skill.** Call it `golden-path`: the stack, GitHub flow, flags, Backlog.md and infrastructure. AGENTS.md names it, and the spec or plan step and `gp-ship` read it.
- **For an unattended factory:**
  - Start runs at the ticket, and use Addy's non-interactive fallbacks.
  - Never run grilling or brainstorming headless.
  - Avoid Superpowers' plan and finish menus, or give an explicit choice in the prompt.

## Other collections (checked by clone; last commit and stars)

- **[GitHub spec-kit](https://github.com/github/spec-kit)** (MIT, 155k, 2026-12-11): template- and process-heavy spec-driven development, now also covering bug fixing and idea assessment.
- **[BMAD-METHOD](https://github.com/bmad-code-org/BMAD-METHOD)** (MIT, 57k, 2026-12-12): version 7.
  - A "Chief of Staff" `bmad` agent with persona agents.
  - A fast lane (`bmad-build`) and full depth.
  - Customisation in `_bmad/custom/`.
  - Heavy ceremony.
- **[gstack](https://github.com/garrytan/gstack)** by Garry Tan (MIT, 144k, 2026-12-13): a strong candidate for the review and ship stages.
  - Commands: `/office-hours`, `/autoplan`, `/review`, `/qa` (in a real browser), `/gstack-ship`, plus a guard against destructive commands.
  - Publishes its evals.
  - Supports Claude Code and Codex.

## Not verified

- Per-plugin star count for pstack.
- Repository creation dates (the clones were shallow).
- Whether Matt's tdd skill drops refactoring from the loop; only Addy's comparison document says so.
- How well Superpowers behaves under `codex exec`; not tested.
