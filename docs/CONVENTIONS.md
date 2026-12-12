# Conventions

How this project does things that recur: where files live, how they are kept in step, and which check a kind of change goes through. Read the section for what you are about to do.

| File | Holds |
|---|---|
| [AGENTS.md](../AGENTS.md) | What every agent must know in every session, and where to read more |
| This file | How recurring work is done. Read when doing that work. No dates and no history |
| [OWNER-PREFERENCES.md](OWNER-PREFERENCES.md) | The owner's choices, each dated |
| [../jz-software-factory/](../jz-software-factory/README.md) | The roles, the Phases, the templates and the glossary the project works by: the Factory Core, never changed for this project alone |
| [project/](project/project-choices.md) | This project's Project Choices, its decision rights, and how each tool runs the factory's steps |
| [machinery-friction-inbox/](machinery-friction-inbox/README.md) | The Machinery Friction Inbox: the Friction Reports and the Pit Stop log |
| [evaluation-cases/](evaluation-cases/README.md) | The project's Evaluation Case files |
| [improvements/](improvements/README.md) | Closed. The improvement proposals written before the factory, kept for their history |
| [explain/](explain/) | Pages that show the owner how the system works, in the two kinds [Explanation pages](#explanation-pages) describes. Never the source of a rule |
| [drafts/](drafts/README.md) | Work in progress with no home yet, kept in the repository so the owner can read it from any device. Nothing in it is a rule |

## Local setup checks

Run all three in a new checkout or worktree before the first build, test or commit, and the Docker and pnpm checks again at the start of each session that builds or tests: they depend on the machine's state that day. Each can be wrong without stopping the commands that follow.

- **Commit identity.** The repository is public, so author and committer are a noreply address, never a personal address. On the owner's machine it is the owner's GitHub noreply address: `git config user.email` must print an address ending in `@users.noreply.github.com`, which `git log -1 --format=%ae --author=@users.noreply.github.com origin/main` prints. Set it with `git config --local user.email <that address>`: the setting is shared by all worktrees of the checkout. A Claude Code cloud session commits as `Claude <noreply@anthropic.com>` instead, so there `git config user.email` must print `noreply@anthropic.com`; [In a cloud session](project/claude-code.md#in-a-cloud-session) says why. No other address is used. Before pushing, check every unpublished commit with `git log --format='%ae %ce' origin/main..HEAD`.
- **Docker.** `docker info` must answer. If the engine is down, start it with `docker desktop start` and wait until `docker info` answers. If it does not answer within a few minutes, or the start is refused, stop and raise it one level up. A Claude Code cloud session skips this check, as [In a cloud session](project/claude-code.md#in-a-cloud-session) says.
- **pnpm.** `pnpm --version` must print the version in the `packageManager` field of `shared/package.json`. If it fails or prints another version, run pnpm as `npx --yes pnpm@<that version>` instead. Read the output, not only the exit code: a broken shim can print an error and still exit 0. A brief passes that form on, as [A brief gives each check as its command](#checks-by-part-of-the-repository) says.

## A new worktree

A worktree holds committed work only and has no installed dependencies.

- **Set it up first.** In a new worktree, or any other copy of the repository with no installed dependencies that an agent works or runs checks in, run [the local setup checks](#local-setup-checks), then `npm ci` at the root, `pnpm install --frozen-lockfile` in `shared/`, and the skills restore in [Skills](#skills), before any check runs. A scratch copy that an agent only runs checks in, such as a Proof Walk's or Examine's, needs only the two dependency installs. When it cannot be set up, a check runs only in the pinned form that [A tool runs as the project installs it](#checks-by-part-of-the-repository) gives, or is reported as not run. The mutation runner's scratch copies are not set up: see "Mutation checks" in `.claude/agents/reviewer.md`. A copy for tests against a stand-in is not installed either; its dependencies are linked to the worktree's, because a second install costs minutes for each Task and the tests need only the packages the worktree already holds: see "Tests against a stand-in" in [Commands that are easy to get wrong](#commands-that-are-easy-to-get-wrong).
- **Team leads that run at the same time** each need their own worktree and test database, and take turns with [the Compose smoke test](#commands-that-are-easy-to-get-wrong).
- **An agent cannot remove the worktree it is standing in.**
- **A test database for a brief.** A brief for a Reviewer, or for an agent that runs the integration tests, gives the `TEST_DATABASE_URL` of a running disposable PostgreSQL 18, never a production credential.
- **Branch names.** A Milestone's branch is named after its backlog entry, `task-N-short-name`. A Batch Branch is `batch/<name>`, as [the factory's Planning](../jz-software-factory/phases/planning.md#planning) says.

### Worktrees for the Implementer, the Tester and the Referee

In [Build](../jz-software-factory/phases/delivery.md#build), the Implementer and the Tester each work in a worktree of their own, and the Referee joins their work in a third. The Team lead creates all three itself, from the Milestone's worktree. The reason: each worktree must start from the Task's starting commit, and the Team lead must be able to read it and remove it.

- **Each with a branch.** `git worktree add -b <branch> <path> <the Task's starting commit>`, not `--detach`, because each agent commits on that branch.
- **Names.** Each branch is named after the Task and the role, for example `<task id>-implementer`, `<task id>-tester` and `<task id>-referee`. Each path is outside the Milestone's worktree.
- **Each is set up** as [A new worktree](#a-new-worktree) says. The Team lead gives each agent its path in the brief.
- **A brief points only at what the worktree holds.** An Engineer's or the Referee's worktree starts from the Task's starting commit, so the Task's entry there holds no approved Task Contract. The brief hands the contract over itself: its text, or the path of a file outside the worktrees, such as one in the Team lead's folder for [throwaway files](#throwaway-files). It never points the agent at the Task's entry, the main checkout or another branch for the contract. An agent whose contract is incomplete reads the file its brief names; with no such file, it stops and asks the Team lead in its report.
- **The Referee merges the two branches** into its own and says in its report where the joined work is. The branches of one checkout are seen from all its worktrees, so nothing is pushed.
- **Removed in Cleanup at the latest:** `git worktree remove <path>`, then `git worktree prune`, then `git branch -D <branch>`.
- **From [Harden](../jz-software-factory/phases/delivery.md#harden) on,** agents work in the Team lead's worktree, one writer at a time.

## Throwaway files

Throwaway files are what an agent writes to try something or to work from and does not hand over: scripts, samples, stand-ins and probes, and the Team lead's working files. Tests against a stand-in, and a probe that needs the project's packages, run in a copy of the repository, as [Commands that are easy to get wrong](#commands-that-are-easy-to-get-wrong) says. Agents that run at the same time can share one scratch folder, as the agents of a Claude Code cloud session do ([In a cloud session](project/claude-code.md#in-a-cloud-session)). In [Build](../jz-software-factory/phases/delivery.md#build) the Implementer never sees the tests and the Tester never sees the code, and their worktrees keep them apart; a shared scratch folder would let either read the other's file, or overwrite and delete one that has the same name.

- **A folder of its own.** An agent keeps its throwaway files in `<scratch>/<role>-<id>/`, for example `<scratch>/tester-TASK-7.2/`. `<scratch>` is the session's scratch folder, or the system's temp directory when the session has none; `<role>` is the agent's profile name; `<id>` is the backlog ID of the Task, or of the Milestone, its brief names, or, for a review of a Draft Spec or a Draft Milestone Map, the Draft's file name. Never in the scratch folder's root, and never in a worktree or the checkout. When its brief names another folder, it uses that one. When the folder already exists, as it can for a later Round's agent or for an agent started again for rework, it adds a suffix such as `-2` and leaves the existing folder alone.
- **Only its own files.** It opens, lists the contents of, runs, overwrites and deletes no file in a scratch folder or a temp directory that it did not create, other than a file its brief hands it. It cleans up by removing its own folder, never by a wildcard over a shared one.
- **Gone before it reports.** It removes its folder before it reports, or names the folder in its report when it leaves something there for the Team lead. The Team lead may open a folder a report names, and removes it in Cleanup.
- **The Team lead too.** Its working files are throwaway files: briefs in draft, notes, diffs and outputs it saved to read, and the archives and sides of a Behaviour Check. It keeps them in `<scratch>/team-lead-<the Milestone's ID>/`, in a Repair one such folder for each Repair Milestone it owns, never in the scratch folder's root, a worktree or the checkout. It keeps that folder until Cleanup and removes it there.
- **Not throwaway files:** the mutation runner's scratch copies, whose place and removal "Mutation checks" in `.claude/agents/reviewer.md` gives, and what a brief tells the agent to keep, such as the Proof Walk. The scratch copy a Proof Walk breaks the feature in is a throwaway file, in the agent's own folder, unless the brief says to keep it.

## Checks by part of the repository

The repository holds two packages, each with its own checks, so the checks a piece of work runs depend on where its files are. An agent runs the checks of each part that the change it makes, or the work it checks, touches: the root's for a change at the root, `shared/`'s for a change in `shared/`, and both for a change in both. A part the change does not touch is not checked. When a brief names the checks, the brief wins.

| Part | Its files | Its checks |
|---|---|---|
| The root | Everything outside `shared/`: the Sites Worker in `src/`, `scripts/`, `tests/`, `.github/`, and the files at the root, such as `package.json` | `npm test` at the root, which builds the Worker and runs the root's tests with `node --test`. The root has no format, lint or typecheck script. One test file: see [Commands that are easy to get wrong](#commands-that-are-easy-to-get-wrong) |
| `shared/` | Everything under `shared/` | From `shared/`: `pnpm run format`, `pnpm run lint`, `pnpm run typecheck`, `pnpm test`, and `pnpm run test:integration` with the `TEST_DATABASE_URL` the brief gives. One test file: see [Commands that are easy to get wrong](#commands-that-are-easy-to-get-wrong) |

- **Test support modules.** Each part of the repository, the root and `shared/`, keeps what its test files share (fixtures, fakes, builders, constants) in its own support folder, which its test files import from: `tests/support/` at the root and `shared/tests/support/` in `shared/`. [Build](../jz-software-factory/phases/delivery.md#build) gives the rule: a separable part's tests go in a test file of their own, and a test file never copies or defines again what lives there.
- **Test names.** In both parts, the root and `shared/`, a `describe` name and a test name say what is tested: the unit, and the behaviour expected of it. The Step, the role or the Task that added a block is history, not part of its name, and stands in a comment at most.
- **The Node version.** Each part needs the Node version that `engines` in its own `package.json` names; `shared/` asks for a later one than the root.
- **A tool runs as the project installs it.** A tool the project installs (Biome, oxlint, Vitest, TypeScript, esbuild, any tool in a part's `package.json`) runs through that part's install: at the root a package script, `npm test` or `npm run build`; in `shared/` a package script such as `pnpm run lint`, or `pnpm exec <tool>`. Never by a bare name through `npx`, `pnpm dlx` or `npm exec`: with no local copy they fetch whatever package has that name from the public registry, which runs code nobody chose in a session that can push. In a copy with no installed dependencies, set it up first, as [A new worktree](#a-new-worktree) says; only when it cannot be set up does the tool run by its real package name, scoped where it has one, at the lockfile's exact version, such as `npx --yes @biomejs/biome@<the lockfile's version> check <file>`, or `npx --yes -p typescript@<the lockfile's version> tsc ...` for a binary whose name differs from its package, or else not at all. A tool the project does not install, such as pnpm or skills, runs by its real name at an exact version, as these conventions give it: `npx --yes pnpm@<version>`, `npx --yes skills@1.5.0`.
- **A brief gives each check as its command.** Whoever briefs an agent that runs checks (an Engineer, the Referee, a Reviewer) gives each check as the exact command line to run, with its part and the folder it runs from, so the agent never composes a command form itself. A brief's checks follow the table above, and a check of one test file takes the form that "One test file" in [Commands that are easy to get wrong](#commands-that-are-easy-to-get-wrong) gives. pnpm is written in the form the briefing session's own [pnpm check](#local-setup-checks) gave: the installed `pnpm`, or `npx --yes pnpm@<version>`.
- **Each Engineer's profile, the Referee's and the Reviewer's** names the checks of each part that its role runs, and when. A profile can run fewer of a part's checks than this table lists.

## Commands that are easy to get wrong

- **One test file.** A command whose plain form hides what the agent must read has its readable form written here, for briefs to pass on. In `shared/`, `pnpm test` runs the whole unit project, and so does `pnpm test -- <file>`. For one file, run `pnpm exec vitest run --project unit <path>` in `shared/` (or `--project integration`). At the root, a test file can hold hundreds of tests, and plain `node --test <file>` prints a line for each passing one, so a failure and its reason are lost among them. Run `node --test --test-reporter=dot <file>` at the root instead: it prints a dot per passing test and, at the end, each failed test with its reason. To run only some of the file's tests, add `--test-name-pattern="<pattern>"`, a regular expression that matches the names of the tests to run, such as the name of the unit they test; the two flags combine. The dot form prints no counts: its exit code says whether anything failed, and exit code 0 means nothing did. A report that must give counts takes them from the part's whole run (`npm test`), not from a second run of the file in the plain form. A root test that reads the built Worker in `dist/` needs `npm run build` first after a change to `src/`.
- **Tests against a stand-in, and probes that need the project's packages.** An agent that wants to run tests against a stand-in, or a probe that imports the project's packages, does it in a copy of the repository in its own folder for [throwaway files](#throwaway-files), never in the worktree. The copy holds the whole repository, not `shared/` alone, so that a test that looks for the repository root above it still runs: the agent creates `<its folder>/copy`, then from the worktree's root runs `git archive -o <its folder>/copy.tar HEAD` and `tar -xf <its folder>/copy.tar -C <its folder>/copy`. `git archive` takes committed files only, so the agent copies its uncommitted files, such as new test files, into the copy too, and writes the stand-in or the probe there. How it changes text in the copy is its own choice: the rule in `CLAUDE.md` "Editing" does not cover a copy that is never committed. Each part's dependencies are linked, not installed again, in Bash: `ln -s <worktree>/shared/node_modules <copy>/shared/node_modules`, and for the root `ln -s <worktree>/node_modules <copy>/node_modules`. In a copy whose `node_modules` is linked to the worktree's, no pnpm command runs, not `pnpm exec`, `pnpm run`, `pnpm test` nor `pnpm install`: any of them may start an install pass, which writes through the link into the worktree's `node_modules`. The tool is called by its binary in `node_modules/.bin` instead, an exception to "A tool runs as the project installs it" in [Checks by part of the repository](#checks-by-part-of-the-repository): from `<copy>/shared`, `./node_modules/.bin/vitest run --project unit <path>`; at the copy's root, the root's form that "One test file" gives, and `npm run build` first where that bullet asks for it; neither is a pnpm command. Nothing is written into the worktree.
- **The Compose smoke test.** `pnpm run smoke:compose` in `shared/` starts the Compose project `media-mcp-smoke`, restarts the database and app containers, takes the project fully down and up again, and ends with `docker compose -p media-mcp-smoke down --volumes --remove-orphans`, which removes only that project's containers, network and synthetic database volume. `--keep` skips the final teardown. The project name is fixed, so only one run per machine at a time: a second run's teardown would remove the first one's stack. Before a run, `docker compose ls --all` must show no `media-mcp-smoke`; if it does, wait or ask the Manager. The teardown removes only what the run created, so a smoke run is the Manager's to approve, not the owner's (see "Pre-approved" in [decision rights](project/decision-rights.md#pre-approved); in Codex, see [codex.md](project/codex.md#limits)).

## Kinds of entry in the backlog

The project's backlog holds several kinds of entry, and a draft list shows them together. A label tells them apart, so that no role offers the owner an idea as waiting work, and no two Managers mark a picked entry in different ways.

| Entry | Kept as | Labels |
|---|---|---|
| Work Request | A draft | `work-request` |
| Product Idea Draft | A draft | `product`, `idea` |
| Machinery Idea Draft | A draft | `machinery`, `idea` |
| Machinery Improvement Order | A task | `machinery-improvement-order` |
| Milestone, and each Task under it | A task; a Task is a subtask of its Milestone | none |

- **Seeing the labels.** `backlog draft list --plain` prints no labels and cannot filter by one. `backlog draft list --json` gives each draft with its `labels`, and `backlog draft view <ID> --plain` prints one draft's `Labels:` line. A new draft gets its labels with `backlog draft create <title> -l "<label>,<label>"`. The quotes matter in PowerShell, which otherwise turns the list into one label with a space in it.
- **Changing the labels of an entry.** `backlog draft edit <ID> --add-label <label>` adds one and `--remove-label <label>` removes one, and `backlog task edit` takes the same two options. Never use `-l` on an edit: it replaces every label the entry has.
- **The Work Request Pool** is the drafts labelled `work-request` that carry no batch label.
- **A Work Request taken by a Release Batch** also carries the label `batch:<name>`, with the batch's name as in its Batch Branch `batch/<name>`. The factory's [Release](../jz-software-factory/phases/release.md#release) says who adds and removes the mark, and when.

## Publishing in this repository

The repository is public. The factory's rule "Nothing secret or private is published", in [Delivery](../jz-software-factory/phases/delivery.md#delivery), says what is read before anything is pushed or attached to a pull request, and where a find goes. This section says only what this project adds.

- **Secret or private, here:** keys, tokens, signed links, private identifiers and local paths.
- **Never committed:** `.local/` and `.env` files.
- **A pull request's description** never contains a credential or a private identifier. Where the evidence quotes a Reviewer's brief word for word, local paths in it are replaced by placeholders such as `<worktree path>`, and the evidence says so.
- **Commit identity:** every unpublished commit carries the noreply identity that [the local setup checks](#local-setup-checks) set and check.
- **Title:** a pull request's title is `<the backlog entry's ID>: <what it delivers>`, for example `TASK-N: <what it delivers>`.
- **Checks:** the workflows in `.github/workflows/` run on the events and paths each one names: most on pull requests into any branch, so for a pull request into a Batch Branch too; `guard-main.yml` only on pull requests into `main`; `release.yml` on pushes to a Batch Branch and on dispatch, never on a pull request. `docs.yml` runs the link check on Markdown changes, which `ci.yml` skips. `guard-main.yml` runs from `main`'s copy: its check `Batch Branch carries a version tag` fails a `batch/<name>` pull request whose head commit carries no version tag.
- **The batch's pull request into `main`** is opened after [Version Tagging](../jz-software-factory/phases/release.md#version-tagging). One opened before it fails `Batch Branch carries a version tag` until that check is re-run after the tag is pushed.
- **Merges:** which merges are pre-approved is in [the decision rights](project/decision-rights.md#pre-approved).

## Explanation pages

A subject the owner is shown (how the factory or the Machinery works) is kept as pages in `docs/explain/`, in two kinds. There are two because a detailed page read first shows too much at once.

| Kind | File | What it is |
|---|---|---|
| Three-Minute Overview HTML | `<subject>-overview.html` | Read first. Slides, one point each, moved through with Next and Previous: what goes in, what comes out, who does what, and where the owner is needed, in two to three minutes |
| Explainer HTML | `<subject>.html` | The focused, interactive view one level deeper, for a question the Overview raised |

- A kept subject starts with its Overview. It gets an Explainer HTML as well when the subject needs more depth than the Overview can show.
- Each page explains rules, or an agreed design, kept elsewhere; its status line says whether what it shows is in force. It is never the source of a rule.
- Each page names every file it explains by its path, for example in a comment at its top.
- An Overview and the Explainer HTML on the same subject never disagree, so a change to anything a page shows, a rule or a draft, updates every page that shows it in the same pull request. Find them by searching `docs/explain/` for the changed file's path, then also update the page of the other kind on the same subject (`<subject>.html` beside `<subject>-overview.html`), if there is one, because it may not name every source.

## Agent docs, skills and profiles

Claude Code and Codex both work in this repository and read the same skills and agent profiles. Each file has one source; the other tool's copy is generated or copied from it and never edited. Where instructions or profiles give a skill's path, they give its source path, `.agents/skills/<name>/SKILL.md`, which both tools can read.

| What | Source | Claude Code reads | Codex reads |
|---|---|---|---|
| Skills | `.agents/skills/<name>/` (installed ones come from `skills-lock.json`) | `.claude/skills/`, a copy | `.agents/skills/` directly |
| Agent profiles | `.claude/agents/<name>.md` | `.claude/agents/` directly | `.codex/agents/<name>.toml`, generated |

### Skills

Each Step of the factory names the one skill it works best with in its Skills field, and what to do without it. This table is the short list for work that reads no Step. Read the skill before starting the work, and follow its steps:

| Work | Skill |
|---|---|
| Starting a Task, or unsure which skill applies | `using-agent-skills` |
| Using a library or API | `source-driven-development`: check the installed version's types and docs first |
| Writing code | `incremental-implementation`, with `test-driven-development` for the tests you write |
| After implementing | `code-review-and-quality`, through the factory's [Review](../jz-software-factory/phases/delivery.md#review) Stage |
| Release work | `shipping-and-launch` |

- Installed skills are restored from `skills-lock.json` and ignored by Git. A skill written for this repository is committed, un-ignored by its own `!` line in `.gitignore`.
- **Restoring the installed skills.** To restore them, for example in a new checkout or worktree, run `npx --yes skills@1.5.0 experimental_install`. In a worktree that is enough, because the agent profiles read skills by their source path. A Claude Code session that loads skills from its own checkout also needs the copy step in `CLAUDE.md`. The restore may rewrite another entry of `skills-lock.json`; undo that change before a commit, with `git checkout -- skills-lock.json` when nothing else in it is meant to change.
- **Adding an installed skill** is a change to the Machinery, reviewed as [Reviewing a change to agent docs](#reviewing-a-change-to-agent-docs) says. Use the pinned tool, never `skills@latest` or an unpinned `skills`, which can rewrite the whole lock file:
  - Run `npx --yes skills@1.5.0 add <source> --skill <name> -a claude-code -y`. `--list` in place of `--skill <name>` lists a source's skills.
  - Check `git diff skills-lock.json`: it must show only the new entry. Add to it by hand the `ref` the source's other entries carry, or the source's release tag, so the restore stays pinned. When they carry none and the source has no release tag, the entry stays without one, and the pull request's description says so. Undo any other changed line, such as the format or another entry.
  - Run the restore above, which installs the skill in `.agents/skills/<name>/`; undo, as above, any line it changed in other entries, and run the copy step when the restore bullet says it is needed.

### Agent profiles

- After changing a profile in `.claude/agents/`, run `node scripts/sync-agents.mjs` and commit the generated `.codex/agents/` files with it. CI fails while they are out of date.
- The script refuses a Claude model and effort pair its model table does not list. The owner chooses the Codex model for a new pair: ask, then add it to the table and to the Codex mapping sentence in [OWNER-PREFERENCES.md](OWNER-PREFERENCES.md).
- Codex loads the `.codex/` folder only when the project is trusted in Codex. Without it, spawn a general agent and pass the profile's body from `.claude/agents/<name>.md` as its brief.
- A Codex agent runs in its parent session's sandbox, and Codex has no per-agent tool list. A profile that has no file-editing tools in Claude Code, such as `reviewer`, limits its writing in Codex by its instructions alone.
- A profile whose `tools:` line names a shell names both `PowerShell` and `Bash`, because the owner's machine is Windows and a Claude Code cloud session is Linux. A profile with no `tools:` line gets every tool.

#### Roles and profiles

Each role an agent plays runs with the profile named below, whose source is `.claude/agents/<name>.md`. What starting an agent "with a profile" means in a tool is in that tool's mechanics file, [claude-code.md](project/claude-code.md#roles-and-profiles) or [codex.md](project/codex.md#roles-and-profiles).

| Factory role | Profile |
|---|---|
| Team lead | `team-lead` |
| Implementer | `implementer` |
| Tester | `tester` |
| Edge-case Tester | `edge-case-tester` |
| Polisher | `polisher` |
| Reviewer, in Review, and the Reviewers the Manager starts in Spec Approval and Milestone Map Approval | `reviewer` |
| Reviewer of a Form Check | `agent-docs-reviewer` |
| Referee | `referee` |
| Scout | `scout` |
| Product Analyst | `product-analyst` |
| Solutions Architect | `solutions-architect` |
| Release Engineer | `release-engineer` |

- **The runs and the judges of a Behaviour Check have no profile.** Each is a general agent with only the brief [the Behaviour Check](../jz-software-factory/phases/delivery.md#behaviour-check) gives it.
- **The Manager has no profile.** [AGENTS.md](../AGENTS.md) says which session is a Manager.

### Reviewing a change to agent docs

A change to anything an agent reads to decide how to act (`AGENTS.md`, `CLAUDE.md`, this file, the factory, the files in `project/`, skills, agent profiles) is a change to the Machinery.

- **Where it is made.** In the factory's [Repair](../jz-software-factory/phases/delivery.md#repair). Its [Form Check](../jz-software-factory/phases/delivery.md#form-check) is the agent docs review: the skill in `.agents/skills/agent-docs-review/SKILL.md`, with a fresh `agent-docs-reviewer` each pass, until the passes end as the Form Check says. In Repair the Form Check always runs.
- **The pass limit** is the one the Repair brief names, as the Form Check says.
- **Links are checked before each pass.** Before each Form Check pass, the author runs `node scripts/check-links.mjs` at the root and has any broken link it lists fixed before the pass starts. The pass's brief carries the script's output, such as "check-links: all resolve". That is a script's output, not a claim about the work, so [the rules for briefing a Reviewer](../jz-software-factory/roles/reviewer.md#how-a-reviewer-is-briefed) do not bar it; it is there so the Reviewer does not spend the pass on relative links and heading anchors that a script checks.
- **The two changes made outside Repair** are named in [How the lists change](project/decision-rights.md#how-the-lists-change). A change to the lists that records the owner's answer goes through the same review, with the lower of the Form Check's two pass limits, the Repair Form Check Pass Limit in [Delivery's Tunable Values](../jz-software-factory/phases/delivery.md#tunable-values). The factory's unblocking fix gets no review when it is made: the next Pit Stop's Repair gives its lasting fix a Form Check.
- **Explanation pages.** When the change alters something a page in `docs/explain/` shows, update those pages as [Explanation pages](#explanation-pages) says.
- **Drafts.** A change that only adds or edits a file in `docs/drafts/` needs no agent docs review, because nothing there is a rule.
- **The skill's notice after round six** goes to the Manager.
- **A finding the skill defers** is written into the evidence under what is still open, with where it goes, or, when the Manager is the author, into its next milestone report.
- **A finding whose fix goes beyond the order** may be left open and go to the Manager, as [the Form Check](../jz-software-factory/phases/delivery.md#form-check) says, though the skill says to fix every Blocking and Material finding.
- **When the limit is reached without approval,** the open findings go to the Manager, as the Form Check says.
