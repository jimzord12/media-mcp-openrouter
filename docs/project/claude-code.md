# The JZ Software Factory in Claude Code

How the steps of [the JZ Software Factory](../../jz-software-factory/README.md) run when the session is Claude Code. Read the factory first. This file only says which Claude Code tool runs each of its steps, and what a Claude Code cloud session has and can do. It never restates a factory rule.

## Roles and profiles

Which profile each role runs with is in [the table of roles and profiles](../CONVENTIONS.md#roles-and-profiles). In Claude Code, starting an agent "with a profile" means it runs with the instructions, tools, model and effort of that profile in `.claude/agents/`.

A session loads the profiles of its checkout once, when it starts. A profile changed later, on any branch, applies from the next session started on a checkout that has the change.

## Steps

| Factory step | In Claude Code |
|---|---|
| Start an agent with a profile | The Agent tool with `subagent_type: <profile name>`, for example `implementer`. |
| [Milestone Briefing](../../jz-software-factory/phases/delivery.md#milestone-briefing) and [Repair Briefing](../../jz-software-factory/phases/delivery.md#repair-briefing): the Manager starts a Team lead in a worktree of its own | The Agent tool with `subagent_type: team-lead` and `isolation: "worktree"`. The harness creates the worktree when the Team lead starts. The Team lead's first act is `git fetch origin`, then creating the Milestone's branch there from the Batch Branch: `git checkout -b <milestone branch> --no-track origin/batch/<name>`. A successor checks out the existing Milestone's branch instead: `git checkout <milestone branch>`. In Repair, the Team lead cuts each later Repair Milestone's branch the same way, in the same worktree. It then sets the worktree up as [the local setup checks](../CONVENTIONS.md#local-setup-checks) say, and restores the skills as [the conventions](../CONVENTIONS.md#skills) say. In Repair, for an order that changes `CLAUDE.md`, `AGENTS.md` or a skill, the old-side runs go next, after each Repair Milestone's branch is cut, as "Run a side of a Behaviour Check" below says. |
| [Build](../../jz-software-factory/phases/delivery.md#build): the Implementer and the Tester each work in a worktree of their own, and the Referee joins them | The Team lead creates them itself, as [the conventions](../CONVENTIONS.md#worktrees-for-the-implementer-the-tester-and-the-referee) say. `isolation: "worktree"` is not used here, because the worktree must start from the Task's starting commit, and the Team lead must be able to read it and remove it. |
| Receive an agent's report | The Agent call returns the agent's final message, which is its report. |
| Start a fresh Reviewer, in [Review](../../jz-software-factory/phases/delivery.md#review), a [Form Check](../../jz-software-factory/phases/delivery.md#form-check), [Spec Approval](../../jz-software-factory/phases/planning.md#spec-approval) or [Milestone Map Approval](../../jz-software-factory/phases/decomposition.md#milestone-map-approval), and the runs and judges of a Behaviour Check | A new Agent call. A sub-agent never sees the conversation of the session that started it, so every Agent call starts a fresh agent. |
| Make a side of a [Behaviour Check](../../jz-software-factory/phases/delivery.md#behaviour-check) | `git archive -o <file>.tar <commit>`, then `tar -xf <file>.tar -C <dir>`, into a new empty folder outside any Git checkout, such as a new folder inside the Team lead's folder for [throwaway files](../CONVENTIONS.md#throwaway-files). Keep `<file>.tar` outside the side's folder, where a run cannot read it. The installed skills are not tracked, so the archive leaves them out: run the restore [the conventions](../CONVENTIONS.md#skills) give from the side's folder, entering it in the same command, which installs the skills the side's own `skills-lock.json` names, so the side holds the skills its instructions name. A side has no `.git`, so undo the restore's change to `skills-lock.json` by extracting it again from the side's archive: `tar -xf <file>.tar -C <dir> skills-lock.json`, and after that remove `<file>.tar`. Then the records are removed, and the scenario's situation staged, as the Behaviour Check says. In this project the records are: everything in `backlog/tasks/`; every file but the `README.md` in `docs/machinery-friction-inbox/` and in `docs/evaluation-cases/`; and every file and folder in `docs/specs/<batch>/` but `spec.md` and `milestone-map.md`, which holds the batch's briefs, decisions, notes, evidence and each Repair's folder with its scenarios, runs and rulings. |
| Run a side of a Behaviour Check | An Agent-tool run starts in a Git checkout that holds the batch's records, whatever side it reads: when the Team lead runs in a cloud session, that session's checkout. So the run's brief names the side's folder as the root of every path it reads and every command it runs, and tells it to read nothing outside that folder. The run also gets `CLAUDE.md`, `AGENTS.md` and `.claude/skills/` loaded from that checkout. So for an order that changes those files or a skill, the old-side runs go early, as the Behaviour Check allows: as soon as the Repair Milestone's branch is cut, and before Repair Milestone Building commits the change in that checkout. The Team lead holds off the refresh of `.claude/skills/` that `CLAUDE.md` asks for until those runs are done, and makes it before the new-side runs. When the change deletes or renames a file of a skill and the refresh runs in its PowerShell form, the Team lead first removes that skill's folder from `.claude/skills/`, because that form merges and removes nothing; the Bash form replaces the whole copy. The order goes to the Manager before its runs in two cases: when its old-side runs cannot go before the change is committed, and when the Team lead is itself an Agent-tool sub-agent in a worktree, because which checkout's instruction files and skills such a Team lead's runs load is not verified. In either case the Manager decides how the order goes on, as at [the Behaviour Check Attempt Limit](../../jz-software-factory/phases/delivery.md#behaviour-check). |
| A Team lead sends a question up to the Manager | `SendMessage` with `to: "main"`. If the tool is listed as deferred, load it first with `ToolSearch`, `select:SendMessage`. The Team lead keeps working on what the question does not block. When everything is blocked, it ends its turn with the question. |
| The Manager answers a Team lead, or tells it something | `SendMessage` with `to:` the Team lead's agent ID. The same Team lead continues, with its context. |
| Start a role the owner talks to: the Product Analyst and the Solutions Architect in Planning and Decomposition, the Product Analyst in Feedback, which the owner starts, and a successor Manager | Each is started as a session of its own that the owner can open and talk to, not as a sub-agent, with a brief that names the role, its profile if it has one, and its role file. In the Claude desktop app: the app's tool that starts a new session. In the Claude Code command line: through Herdr, the owner's tool for running several sessions. The Release Engineer need not be such a session: it is a sub-agent with the `release-engineer` profile. |
| A role the owner talks to and the Manager reach each other | Everything they hand each other, such as the Handover, a Draft Spec for examination or a Reviewer's findings, is a file on the Batch Branch, as [Planning](../../jz-software-factory/phases/planning.md#planning) says every Handover inside it is written down. The session that writes it pushes it and says so. When the Manager started the other cloud session, the word goes between them by `send_message`, as [In a cloud session](#in-a-cloud-session) says. Otherwise, as for a session the owner started, the owner carries the word between them, such as "the draft is ready" or "the findings are on the branch", and each reads the files. |
| [Evidence Writing](../../jz-software-factory/phases/delivery.md#evidence-writing): the cost line of each agent | The Agent tool's result reports each agent's tokens, tool calls and duration. The model is the profile's. Money is not reported, so the line says "not reported" for it. |
| A Team lead's succession, [when its context runs low](../../jz-software-factory/roles/team-lead.md#when-its-context-runs-low) | Once the outgoing Team lead has pushed, the Manager removes its worktree first, because Git refuses to check out one branch in two worktrees. It then starts the successor as in Milestone Briefing above. |
| [Cleanup Verification](../../jz-software-factory/phases/delivery.md#cleanup-verification): let the Team lead go | The Manager lists the worktrees and branches with `git worktree list` and `git branch --all`, removes the worktree the harness created for the Team lead, and stops continuing the Team lead. |

## In a cloud session

When a session runs in a Claude Code cloud session, these steps run differently from the table above. Every other step runs as the table says.

| Factory step | In a cloud session |
|---|---|
| Milestone Briefing and Repair Briefing: the Manager starts a Team lead in a worktree of its own | The Claude Code Remote tool `create_session`, with the repository as `source_url`, the Batch Branch as `source_revision`, the project's environment as `environment_id` (see [The cloud environment](#the-cloud-environment)), the brief as `prompt`, and the `model` and `effort` from the front matter of `.claude/agents/team-lead.md`. Not the Agent tool, whose agents can start no agent. A session started this way gets no profile, so the prompt names the role and has the session read and follow that profile and its role file, `jz-software-factory/roles/team-lead.md`. The new session's checkout stands for the Team lead's worktree: there it cuts the Milestone's branch, or a successor checks it out, and sets the checkout up as the Milestone Briefing row above says, except for what the environment has already done. `create_session` returns the Team lead's session ID. |
| A Team lead sends a question up to the Manager | The Claude Code Remote tool `send_message` with `session_id: "@parent"`, which reaches the session that created it. It then goes on as the row above says. |
| The Manager answers a Team lead, or tells it something | `send_message` with `session_id:` the Team lead's session ID. |
| Receive an agent's report, from the Team lead | No call returns the Team lead's report between sessions. The Team lead sends each report, READY, CLEANED UP and its others, with `send_message` and `session_id: "@parent"`. |
| Receive a message from the other session | A message arrives as a notification, which the receiver reads with `ReadNotifications`. |
| A Team lead's succession | Once the outgoing Team lead has pushed, the Manager archives its session with the Claude Code Remote tool `archive_session`. The successor is a new session, started as in Milestone Briefing above. No worktree is shared, so none is removed. |
| [Pull Request Merge](../../jz-software-factory/phases/delivery.md#pull-request-merge): delete the Milestone's remote branch, and [Batch Branch Merge](../../jz-software-factory/phases/release.md#batch-branch-merge): delete the Batch Branch | A cloud session cannot delete a remote branch, so the Manager takes its deletion to the owner, as [On GitHub](#on-github) says; Cleanup Verification does not count it as left. Where the repository deletes head branches on merge, there is nothing to take. |
| Cleanup Verification: let the Team lead go | The Team lead's session has a machine of its own, so the Manager lists the branches with `git fetch --prune origin` and `git branch --all`. In place of removing a worktree the harness created, it archives the Team lead's session with `archive_session`, which releases that machine and every worktree on it. |

No brief written for a cloud session asks for the service image to be built or for [the Compose smoke test](../CONVENTIONS.md#commands-that-are-easy-to-get-wrong) to run, not even on condition that Docker answers. A cloud session cannot do either: Docker Hub refuses its anonymous pull of the base image, and the build container does not trust the session's TLS-intercepting proxy. The image is checked by the `Build image` job of the Release workflow, which runs on GitHub's runner on each push to a Batch Branch. So a Dockerfile change gets its image check only once it is merged into the Batch Branch; `ci.yml` builds no image. The Compose smoke test runs in a session on the owner's machine, through the Manager.

The Docker check of [the local setup checks](../CONVENTIONS.md#local-setup-checks) does not apply in a cloud session either: the Docker daemon is not running when the session starts. The daemon is started by hand only for the integration tests' disposable PostgreSQL 18 (`TEST_DATABASE_URL`): `nohup dockerd > <a log file of the session's own> 2>&1 &`. Then `docker info` must answer. Then the database is started as [the README](../../README.md#run-the-shared-service) says, with the `postgres:18` image. If Docker Hub refuses that pull, the session pulls `mirror.gcr.io/library/postgres:18`, the same official image, and runs the README's command with that reference in place of `postgres:18`, without asking the Manager. The session that started the database then records the image reference with its digest and the server's answer to `SELECT version()` where the integration tests' result is reported, such as the milestone evidence. Only when the mirror refuses too do the integration tests go to the Manager. The daemon does not survive a restart of the session's machine, so after one it is started again.

The agents a Team lead starts with the Agent tool share the session's scratch folder with it and with each other. Each agent keeps its throwaway files in a folder of its own there, as [Throwaway files](../CONVENTIONS.md#throwaway-files) says, and a brief may name each agent's own folder.

### What auto mode refuses

The session's auto mode safety check may refuse a `curl` to an outside host. Such a page is read through an agent of the Agent tool's `web-fetch` agent type instead. When that agent cannot read it either, the page is read as [The cloud environment](#the-cloud-environment) says, in its paragraphs on the network. It may also refuse a force push, such as `git push --force-with-lease` of a branch whose pull request was squash-merged. Merge the remote branch in and push without force instead. It may also refuse merging a Batch Branch into `main`. That merge is then the owner's touch, as [On GitHub](#on-github) says.

### The cloud environment

This project's cloud sessions run on the personal cloud environment named `media-mcp-openrouter`, not on "Default". The Manager starts every session of this project on it: it finds the environment by name with the Claude Code Remote tool `list_environments` and gives its `environment_id` to `create_session`. The owner picks it for each new session the owner starts.

The environment's setup script runs each time a session's machine is built. The Claude process may already be running then, so only the script's changes on disk reach it, such as files and links, not the environment variables it sets, such as `PATH`. A session on the environment starts with:

- Node 26 first on the `PATH` of every Bash shell, the Bash tool's included. The Bash tool's shell takes its `PATH` from the Claude process, not from `~/.bashrc`, and on that `PATH` `/root/.local/bin` comes before `/opt/node22/bin`. So the script links `node`, `npm`, `npx`, `backlog`, `pnpm` and `pnpx` from Node 26's bin directory into `/root/.local/bin`. For other shells, it also writes its `PATH` line as the first line of `~/.bashrc`, before the line that ends the file early for a non-interactive shell.
- The Backlog.md CLI, `backlog`.
- pnpm at the version in the `packageManager` field of `shared/package.json`, installed globally under Node 26, so `pnpm` runs without `npx`. The script names that version itself, so a change to the field is proposed for the script too, as the paragraph on changing it below says.
- The installed skills restored, and Claude Code's copy in `.claude/skills/` refreshed, as [CLAUDE.md](../../CLAUDE.md) says.
- The commit identity set to `Claude <noreply@anthropic.com>` in the checkout's local Git config. It is the identity the session's stop hook asks for, and GitHub shows its commits as Verified.
- `npm ci` done at the root.

Still done by hand:

- Before the first command that needs Node 26 or `backlog`, `node --version` runs in a plain Bash call. It prints v26. When it prints another version, each such command starts with `export PATH="<the Node 26 bin directory>:$PATH"`, the directory `/opt/nvm/versions/node/v26.<x>.<y>/bin`, and the friction is raised as [Delivery's rule on friction](../../jz-software-factory/phases/delivery.md#delivery) says, because the setup script did not do its job.
- [The local setup checks](../CONVENTIONS.md#local-setup-checks) still run, except the Docker check, as above. The commit identity check runs before the first commit, with the cloud session's address that the check names. The script only makes it pass. When the check prints another address, `git config --local user.name Claude` and `git config --local user.email noreply@anthropic.com` set it, and the friction is raised as [Delivery's rule on friction](../../jz-software-factory/phases/delivery.md#delivery) says, because the setup script did not do its job.
- When the pnpm check fails there, pnpm runs in the `npx --yes pnpm@<version>` form it gives, and the friction is raised as [Delivery's rule on friction](../../jz-software-factory/phases/delivery.md#delivery) says, because the setup script did not do its job.
- `pnpm install --frozen-lockfile` runs in `shared/`, as [A new worktree](../CONVENTIONS.md#a-new-worktree) says: the script runs only `npm ci`, at the root.
- A worktree made in the session is set up as [A new worktree](../CONVENTIONS.md#a-new-worktree) says. The script sets up only the session's checkout.
- A tool a session installs globally under Node 26 needs its own link in `/root/.local/bin`. The session makes the link for itself, and proposes it for the setup script, as the paragraph below says, so that later sessions have it.

The setup script is a setting of the environment, not a file in the repository. It is changed in the Claude app, under Settings, Environments, or proposed from a session with the Claude Code Remote tool `update_environment`, which the owner approves.

The environment's network is limited to the package registries, the MCP servers and a list of named hosts. A page the network blocks is read through a tool that fetches from outside the session's network, never around that network, such as through another proxy, a mirror of the page of unknown origin, a route that carries a key the brief keeps out, or by asking for `curl` to be allowed. A documentation page the session cannot read, on a host not listed or on one reached only through a route the brief keeps out, is read through a `web-fetch` agent first, as [What auto mode refuses](#what-auto-mode-refuses) says. When that agent cannot read it either, such as on a DNS failure, the Manager or a Team lead whose session lists the web-scraping connector (Supadata) reads the page through it: the connector fetches from outside the session's network and sends no key. That read is not a call that the profiles' line on paid or external services bars. Its tools, such as `supadata_scrape`, appear under an MCP server's name; when they are listed as deferred, the reader loads them first with `ToolSearch`. It reads one page per fact it needs, with no crawl and no map of a site, and records the URL and the quote where it uses the fact, such as a Draft Spec, notes or a report, so a reader can check it.

Every other agent, such as an Engineer, a Tester, a Reviewer, any other agent a Team lead starts or a role the Manager starts, does not call the connector itself, even when its session lists it: the connector spends the owner's credits, and the Team lead is already each of its agents' one channel. It asks the role that started it, naming the page and what it needs from it. An agent a Team lead started asks its Team lead, which reads the page through the connector or, when its session does not list it, asks the Manager. The agent that asked records the URL and the quote it was given where it uses the fact, as the one that read the page does.

### On GitHub

A cloud session reaches GitHub through a proxy that allows only part of what the factory's steps need.

- **Works:**
  - `gh api` (REST) only: reading pull requests, their checks, workflow runs and job logs; reading rulesets and their rule suites (`rulesets/rule-suites`); opening a pull request and merging one. A pull request is opened with `gh api repos/<owner>/<repo>/pulls -f title=<title> -f head=<branch> -f base=<Batch Branch> -F body=@<file>`, in place of `gh pr create`.
  - Pushing branches with `git push`.
  - Starting a workflow by `workflow_dispatch`: `gh api -X POST repos/<owner>/<repo>/actions/workflows/<file>/dispatches -f ref=<branch or tag>`, which answers HTTP 204.
- **Refused:**
  - `gh pr`, `gh issue` and the other porcelain commands, and GraphQL.
  - Deleting a remote branch, by `git push --delete` or by the API.
  - Pushing or deleting a tag, by `git push` or by the API.
  - Creating a ref through the API.
  - Writes under `check-runs` and `check-suites`.
  - Reading Environments, Actions variables and user packages, and the secrets path under `actions/`.
- **Not yet tried from a cloud session:** re-running a run's failed jobs, `gh api -X POST repos/<owner>/<repo>/actions/runs/<run id>/rerun-failed-jobs`.

A step that is refused or not yet tried goes to the Manager, which takes it to the owner or to a session on the owner's machine. The tag push of [Version Tagging](../../jz-software-factory/phases/release.md#version-tagging) is refused, so it is done on the owner's machine. The `workflow_dispatch` of [Deploy](../../jz-software-factory/phases/release.md#deploy) works from the cloud session.

A Deploy Grant, as [Deploy Decision](../../jz-software-factory/phases/release.md#deploy-decision) allows, moves the decision to the Manager, not the hands. A step of Release that the session cannot take stays the owner's touch, asked as a request to do that one action, not as a decision: the tag push above, and a merge into `main` that [auto mode refuses](#what-auto-mode-refuses).

## Limits

- **Three levels:** the Manager, the Team lead and the agents a Team lead starts, as [the Team lead's file](../../jz-software-factory/roles/team-lead.md#the-agents-it-starts) says.
- **Messages are delivered between steps,** not in the middle of one. A Team lead's question reaches the Manager when the Manager's current step ends, and the reverse. Neither side waits idle for an instant reply.
- **An idle agent cannot be shut down from outside.**
- **A worktree the harness created for a Team lead** is removed by the Manager, in Cleanup Verification.
- **A cloud session is not held to a profile's tool list.** A session started with `create_session` has the session's tools, whatever profile it reads and follows.
- **Shell, skills and editing rules** for Claude Code are in [CLAUDE.md](../../CLAUDE.md).

## Not yet verified

None of these has run on a real Release Batch in Claude Code. A normal Release Batch confirms or corrects them.

- The roles the owner talks to, started by the Manager. Opening and talking to a session that another session started works in the Claude desktop app and through Herdr, but it has not run on a real Release Batch.
- A Team lead creating the worktrees for the Implementer, the Tester and the Referee.
- A Team lead's succession.
- A Milestone merged into a Batch Branch, end to end.
- In a cloud session: a Team lead's succession, and Cleanup Verification by `archive_session`.
- In a cloud session: a new session starting set up by the environment's setup script.
