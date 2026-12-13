# What we know: a digest

Written on 13 December 2026 from the frozen archive in `jz-hub` (`archive/2026-12/`) and the owner's decisions taken after the Mastra direction draft.

Sources are paths in the `jz-hub` repository. "The direction" means `jz-hub: archive/2026-12/01-direction/factory-mastra-direction-2026-12-13.md`. "The book" means `jz-hub: archive/2026-12/03-book/`, an earlier design (decisions D1 to D64) that was never built. Where the two disagree, the direction wins: it is later. Lines marked **(owner, after the archive)** come from the owner's decisions after the direction draft and have no archive source.

## 1. What the factory is, and what it is not

jz-factory is an engine that runs coding agents unattended, 24/7, on a Raspberry Pi 5 at the owner's home. It is started by events: a changed file on `main`, a GitHub issue, a webhook (an alert), a schedule. It runs workflows. A workflow is a chain of steps; an agent step starts a fresh, unmodified `claude -p` or `codex exec` in a container, on the owner's own subscription. The factory owns the safety around those agents: containers, the Git keeper, credentials, usage windows and the owner's controls. Source: the direction, sections "Decided by the owner" and "The picture" (`jz-hub: archive/2026-12/01-direction/factory-mastra-direction-2026-12-13.md#decided-by-the-owner`).

What it is not:

- **Not a flow engine of its own.** Mastra's workflows are the engine (`jz-hub: archive/2026-12/01-direction/factory-mastra-direction-2026-12-13.md#what-this-replaces`).
- **Not a way of working.** Playbooks, skills, golden paths and work-tracking conventions are content, kept in a separate content repository the factory never names or reads. **(owner, after the archive)**
- **Not an API-key product.** No Mastra agents, no model-provider packages, no Agent SDK wrappers (`jz-hub: archive/2026-12/01-direction/factory-mastra-direction-2026-12-13.md#decided-by-the-owner`, item 3).
- **Not a merger.** Agents never merge; the owner merges, and `main` is protected (`jz-hub: archive/2026-12/01-direction/factory-mastra-direction-2026-12-13.md#one-feature-start-to-finish`, row 8).

## 2. Decisions so far

| # | Decision | Source |
|---|---|---|
| 1 | Mastra's workflows are the engine; the factory does not write its own | `jz-hub: archive/2026-12/01-direction/factory-mastra-direction-2026-12-13.md#decided-by-the-owner` (item 2) |
| 2 | The factory's HQ is a slim Mastra app: one Node service on the Pi, run by systemd | same, item 2 and "On the Raspberry Pi" |
| 3 | Subscriptions only; agents are the unmodified `claude -p` and `codex exec`, in a container, on the owner's own login | same, item 3 |
| 4 | The engine drives the flow, with a fresh agent per step (replaces the book's D2, D37; settles D41) | same, item 4 |
| 5 | Containers are stateless: an agent reads its context from the repository and writes results back in Git | same, item 5 |
| 6 | Product repositories are private, with GitHub Pro, which protects `main` (replaces D53's "HQ alone guards `main`") | same, item 6 |
| 7 | Both Claude Code and Codex may run (replaces D34's "Claude only") | same, item 6 |
| 8 | Workflows live in each product repository under `.jz-factory/`, beside the context layers the agents get | **(owner, after the archive)** |
| 9 | Agents may read `.jz-factory/` but never change it: the Git keeper refuses an agent commit that touches it; the factory reads workflows only from the protected `main` | **(owner, after the archive)** |
| 10 | Hiding `.jz-factory/` from containers was rejected: Git history would still expose it | **(owner, after the archive)** |
| 11 | Each product picks its own workflow set; two products on one machine can run different sets | **(owner, after the archive)** |
| 12 | Workflow sets are content, not factory code; the factory offers an SDK of building blocks (agent run, run tests, ask the owner, ship) | **(owner, after the archive)** |
| 13 | The agent-run block takes four inputs: a playbook (skill), named context layers, input files, and a result contract (a fixed last line the flow branches on; idea from gstack's `GSTACK_RESULT`) | **(owner, after the archive)** |
| 14 | Triggers are generic: a file matching a pattern changed on `main` with a front-matter value; GitHub issues; webhooks; schedules. The product's config fills in the patterns | **(owner, after the archive)**; replaces the work-folder trigger in the direction's spike |
| 15 | The factory is tested with its own example workflow set, deliberately unlike any real one (for example a two-step "solo writer" set that writes a document) | **(owner, after the archive)** |
| 16 | One subscription shared across projects means one queue across projects | **(owner, after the archive)**; replaces D51's "one active project at a time" |
| 17 | Planning uses Matt Pocock's Wayfinder skill on GitHub Issues; the factory's plan is this repository's map | **(owner, after the archive)** |
| 18 | The direction is agreed but not proven; a spike proves it before anything else is built | `jz-hub: archive/2026-12/01-direction/factory-mastra-direction-2026-12-13.md#the-spike` |
| 19 | The earlier core design (own primitives, loader, extensions) is paused; its safety parts may still feed the slim HQ | `jz-hub: archive/2026-12/01-direction/factory-core-design-2026-12-13.md` (status line) |

## 3. The architecture as understood today

### What runs on the machine

| Part | What it is | Trust |
|---|---|---|
| The factory (slim HQ) | A Node app using Mastra: workflows, intake route, agent step, notifier, run state in one SQLite file | Trusted, on the host |
| The Git keeper | A container holding the GitHub token; the only thing that pushes | Trusted |
| The agent image | Git, Node, the `claude` and `codex` CLIs, pinned skills | Untrusted when running |
| Docker | Runs one agent container per step | Host |
| Tailscale | Reaches Mastra's Studio UI from the phone | Host |

Source: `jz-hub: archive/2026-12/01-direction/factory-mastra-direction-2026-12-13.md#on-the-raspberry-pi`. The subscription token is the only credential an agent container gets; the GitHub token never leaves the Git keeper (same section).

### How a project joins

1. The Git keeper mirrors the repository onto the Pi.
2. A webhook is added on GitHub; GitHub reaches the Pi through a tunnel, or the factory polls instead.
3. The product's config tells the factory which events start which workflow.

Source: `jz-hub: archive/2026-12/01-direction/factory-mastra-direction-2026-12-13.md#how-a-project-joins`. The direction names the config `.factory.yaml`; with decision 8 the workflows and config sit under `.jz-factory/` instead **(owner, after the archive)**. The exact file name is not settled.

### How a workflow runs

- A trigger starts a run of the product's workflow, read from `main` **(owner, after the archive)**.
- Each agent step: make a fresh worktree on the item's branch; `docker run` the agent image with the brief, the skill and the inputs; the agent commits and exits; the Git keeper pushes (`jz-hub: archive/2026-12/01-direction/factory-mastra-direction-2026-12-13.md#a-playbook-as-a-mastra-workflow`).
- An approval step suspends the run and sends a notification with an approve link; a suspended run survives a reboot (same file, "One feature, start to finish").
- A test-and-fix loop runs with a round limit, then asks the owner (same).
- A ship step opens a pull request through the Git keeper; the owner merges (same).
- After a reboot, a waiting run is still waiting; a running step starts again in a fresh worktree (same).

### What Mastra gives, and what the factory builds

| Need | Mastra gives | The factory builds |
|---|---|---|
| Steps, branches, loops, one pass per item | `.then`, `.branch`, `.dountil`, `.foreach` with concurrency | The SDK blocks workflows compose |
| Run and step state, history | Run storage (libSQL), Studio's graph view | A phone view, if Studio is not enough |
| Ask the owner and wait | `suspend()` and `resume()`, surviving a reboot | The notifier and the approve link |
| A time-out with a default | Partly: a sleep beside the wait | A little glue |
| Recovery after a crash | Suspended runs survive; a running step re-runs from its start | Every step safe to re-run: a fresh worktree per attempt |
| Schedules | Built in, best-effort | — |
| Webhook intake | Nothing | A small route that starts a run |
| The agent step | Nothing | Run the CLI with its inputs, read its result line |
| Containers | Nothing | `docker run` per step |
| Git keeper, `main` guard, no secrets in agents, no CI changes | Nothing | Kept from the book |
| Usage-limit waits | `sleepUntil(reset)` | Detecting the limit in the CLI's output |
| Pause, resume, abandon | Cancel a run, pause schedules | Glue that stops new steps while paused |
| Pins | Nothing | Pin the workflow version per run |
| Login slots | Nothing | Kept from the book |

Source: `jz-hub: archive/2026-12/01-direction/factory-mastra-direction-2026-12-13.md#what-mastra-replaces-in-the-book`. In short: Mastra takes the flow-engine half; the factory keeps the safety half, which no other project offers (same section).

Mastra facts that shape the build (`jz-hub: archive/2026-12/02-research/workflow-engines-research-2026-12-13.md#1-mastra`):

- A step running at a crash re-runs from its start; call `restartAllActiveWorkflowRuns()` at boot or run the recovery loop, or runs stay stuck in "running".
- No step-duration cap was found; long agent steps (30 to 90 minutes) are fine.
- Cron skips missed occurrences; there is no generic inbound webhook trigger.
- Without authentication, Studio and every API route are open; Simple Auth and JWT are free.
- JSON ("dynamic") workflows are beta; there is no native YAML.
- Apache-2.0, except an `ee/` folder; everything the factory needs is Apache-2.0.
- Releases come almost daily; expect churn. A Pi 5 run is unverified.

## 4. Constraints and the terms of service

| Status | Claude (Pro, Max, Ultra) | Codex (ChatGPT plan) |
|---|---|---|
| Allowed | The unmodified `claude` binary on the owner's own server, for the owner's repositories, started by scripts or events; `claude -p`; `CLAUDE_CODE_OAUTH_TOKEN` from `claude setup-token` | `codex exec` or `codex app-server` on the owner's trusted private server; allowed but discouraged |
| Grey | 24/7 parallel fleets (limits "assume ordinary, individual usage"); the Agent SDK on a personal subscription; ACP adapters | Extracting output programmatically; any public repository |
| Forbidden | Sharing the account or token; serving others; tools that lift the OAuth token or spoof the harness | Sharing the account; getting around limits; sharing one `auth.json` across concurrent jobs |

Source: `jz-hub: archive/2026-12/02-research/factory-frameworks-research-2026-12-13.md#1-terms-of-service`.

- **Usage windows.** Claude Max: a rolling 5-hour window plus weekly caps, shared with chat. Codex Plus: 5 hours plus weekly. Codex Pro: no 5-hour limit today; weekly may apply (same file, "Usage windows").
- **A 24/7 fleet will hit the weekly cap.** Queue the work and respect resets; never rotate accounts (same file, "3. Recommendation", main risks).
- **Never through Mastra's Claude packages.** `@mastra/claude` needs an API key; `@mastra/acp` and `ai-sdk-provider-claude-code` are grey (`jz-hub: archive/2026-12/02-research/workflow-engines-research-2026-12-13.md#1-mastra`).
- **Extra usage stays off,** so a limit stops agents instead of billing the owner (`jz-hub: archive/2026-12/03-book/20-pi-infrastructure.md`, "Subscription logins").
- **Terms change.** Anthropic tightened third-party use between January and April 2026; re-check the legal page before relying on this (`jz-hub: archive/2026-12/02-research/factory-frameworks-research-2026-12-13.md#3-recommendation`).
- **The Pi.** 8 GB of memory and a microSD card; memory limits how many agents run at once (`jz-hub: archive/2026-12/03-book/20-pi-infrastructure.md`).

## 5. The safety model carried over from the book

These guarantees are the factory's, enforced in its code and the Git keeper, never by workflow files, so no workflow set can remove them (D64, `jz-hub: archive/2026-12/03-book/decisions.md`). The direction keeps them "as designed" (`jz-hub: archive/2026-12/01-direction/factory-mastra-direction-2026-12-13.md#what-mastra-replaces-in-the-book`).

| Guarantee | D | Source |
|---|---|---|
| Agents run in containers; the container, not a permission prompt, is the boundary | D27, D44 | `jz-hub: archive/2026-12/03-book/04-running-agents.md` |
| Only the Git keeper pushes; no agent container holds a GitHub credential | D32 | `jz-hub: archive/2026-12/03-book/06-reporting-and-enforcement.md#how-code-moves` |
| Finished work reaches the keeper as a `git bundle`, checked and pushed from a fresh repository; no workspace is mounted into it | D47 | same |
| The keeper pushes fast-forward only, and refuses every push to `main` | D38, D53 | same |
| If `main` moves any other way, the factory pauses the project and tells the owner | D53 | same |
| Agents cannot change CI: the tokens have no Workflows permission | D48 | `jz-hub: archive/2026-12/03-book/06-reporting-and-enforcement.md#what-agents-cannot-change` |
| No secret's value ever enters an agent container | D35 | `jz-hub: archive/2026-12/03-book/20-pi-infrastructure.md` |
| A login slot holds the credential file only; each container gets a fresh config folder | D49 | `jz-hub: archive/2026-12/03-book/04-running-agents.md` |
| Permission mode and hooks sit in root-owned managed settings no agent can edit | D49 | same |
| The headless `claude setup-token` token as the fallback to slots, kept in RAM (tmpfs), revoked by the card-loss runbook | D54 | same |
| Containers never share one writable login | D51 | same |
| Containers: non-root, no Docker socket, capabilities dropped, memory and process limits, internet only (no Pi, home network, tailnet) | — | `jz-hub: archive/2026-12/03-book/20-pi-infrastructure.md` |
| Firewall rules and memory limits are checked before every start; a start is refused when they are wrong | — | same |
| Messages from a container are hostile input (no links, size caps, strict IDs, schemas) | D47 | `jz-hub: archive/2026-12/03-book/06-reporting-and-enforcement.md#how-hq-hears-from-agents` |
| The owner can pause, resume, set a quiet schedule and abandon; no workflow can unpause | D50 | `jz-hub: archive/2026-12/03-book/12-states.md#the-owners-controls-pause-resume-abandon-d50` |
| Each run keeps the versions it started with (workflow, image, CLI) | D52 | `jz-hub: archive/2026-12/03-book/decisions.md` |
| Work records travel in Git with the work; runtime state stays on the Pi and is rebuilt from Docker and GitHub | D30 | `jz-hub: archive/2026-12/03-book/05-state-and-durability.md` |
| Every step is safe to re-run; a rerun resets its worktree; at most 2 reruns after a crash | D37 | `jz-hub: archive/2026-12/03-book/12-states.md#crashes-records-and-guards` |
| A stuck run tells the owner (starts refused 15 minutes; no step finished in 6 hours with no known wait) | D37 | `jz-hub: archive/2026-12/03-book/12-states.md#when-a-step-fails` |
| Conditions only the owner can fix (login expired, token refused, CI limit) wait as `owner (<reason>)` with one notification | D37 | `jz-hub: archive/2026-12/03-book/12-states.md#waiting-reasons-and-failures` |
| A dead-man check: an outside heartbeat alerts when the factory goes silent | — | `jz-hub: archive/2026-12/03-book/20-pi-infrastructure.md` |
| New (owner, after the archive): an agent commit touching `.jz-factory/` is refused | — | **(owner, after the archive)** |

Spikes from the book still relevant (`jz-hub: archive/2026-12/03-book/21-spikes.md`): S1 (unattended login), S3 (container reaches the internet only), S4 (push from a bundle), S6 (power cut), S13 (no first-run dialog), S14 (hostile input), S16 (a real usage limit), S17 (memory limits enforced), S19 (revoking a login), S20 (arm64 image), S21 (install cost on the card). S2, S7 and S8 concerned Herdr and standing roles, which the direction dropped.

## 6. Lessons from real use (Factory V0, in another project)

All in `jz-hub: archive/2026-12/05-friction-inbox/`.

| Lesson for the engine | Source file |
|---|---|
| A Codex team on Plus used a 5-hour window in 12 to 30 minutes; resuming after the reset worked | `2026-12-04-codex-plus-allowance-runs-out-in-minutes.md` |
| An unattended agent that asks a question stalls while its window runs; Codex asked for pre-approved actions | `2026-12-04-codex-asks-for-what-is-pre-approved.md` |
| A permission classifier refused ordinary commands (push, branch delete, merge); do not depend on one unattended | `2026-12-07-auto-mode-refuses-ordinary-commands.md` |
| Same: a pre-approved merge was refused | `2026-12-06-session-safety-check-refuses-pre-approved-records-merge.md` |
| Cloud sessions cannot push tags, set secrets or merge to `main`; such acts belong to the trusted side | `2026-12-11-cloud-sessions-cannot-tag-set-secrets-or-merge-to-main.md` |
| A session's GitHub access was narrower than the flow needed | `2026-12-07-github-access-of-a-cloud-session-is-narrower-than-the-factory-needs.md` |
| Agents sharing one scratch folder broke blind separation; give each step its own temp folder | `2026-12-07-blind-engineers-share-one-scratch-folder.md` |
| Same, for the coordinating agent's notes | `2026-12-09-team-lead-scratch-notes-not-covered.md` |
| A setup script put Node on `~/.bashrc`, which non-interactive shells do not read | `2026-12-09-setup-script-leaves-node-26-off-the-path.md` |
| Checkouts lacked tools, skills and the commit identity | `2026-12-06-cloud-session-checkout-not-set-up.md` |
| Docker Hub rate-limited anonymous pulls; a TLS proxy was not trusted inside builds | `2026-12-07-cloud-session-cannot-pull-the-base-image.md` |
| A network policy blocked a needed docs host | `2026-12-07-cloud-session-network-blocks-northflank-docs.md` |
| A bare `npx biome` installed and ran an unrelated package; pin every tool | `2026-12-09-bare-npx-fetched-an-unrelated-package.md` |
| Agents still ran unpinned tools through `npx` despite a written rule | `2026-12-11-agents-still-run-pnpm-and-vitest-through-npx.md` |
| Agents edited files with Python scripts despite the rule; prose rules slip, guards hold | `2026-12-10-implementer-edited-source-with-a-python-script.md`, `2026-12-11-team-lead-edited-a-record-with-a-python-replace.md` |
| An edit-only rule made a mechanical file move cost a full re-typing | `2026-12-09-edit-only-rule-blocks-mechanical-file-moves.md` |
| A hook asked for a commit identity the checkout did not use; set identity once, in one place | `2026-12-10-stop-hook-commit-identity-differs-from-checkout.md` |
| A profile named a model the launcher could not start; validate model names before a run | `2026-12-09-team-lead-profile-model-is-not-what-runs.md` |
| A step's input was not in the commit it started from; inputs must be in Git at the start commit | `2026-12-10-task-contract-not-in-the-tasks-starting-commit.md` |
| A run saw more than intended: worktree branch names, old records, the session's own instruction files | `2026-12-08-behaviour-check-sides-leak-into-runs.md` |
| Untracked, restored skills were missing from a plain copy of the repository | `2026-12-10-behaviour-check-side-has-no-installed-skills.md` |
| A merging copy step left stale skill files; rebuild such folders fresh | `2026-12-10-skills-copy-step-leaves-stale-files.md` |
| A skill installer at `@latest` rewrote the lock file silently; pin the installer | `2026-12-07-adding-a-skill-rewrites-skills-lock.md` |
| Sub-agents lacked tools and could not start agents; the engine, not an agent, should start each agent | `2026-12-07-delivery-cannot-run-as-written-in-a-cloud-session.md` |
| No message channel between agent sessions; the owner carried messages | `2026-12-06-no-message-channel-between-owner-facing-roles-and-the-manager.md` |
| An agent merged before required records steps; ordering must be enforced by the flow | `2026-12-11-manager-merged-before-close-records.md` |
| A branch was merged into `main` by mistake; protect `main` | `2026-12-07-batch-branch-merged-into-main-during-planning.md` |
| Review loops kept finding faults in the last fix up to the round limit | `2026-12-06-form-check-of-a-large-change-took-nine-rounds.md`, `2026-12-10-form-check-fixes-open-new-findings-to-the-pass-limit.md` |
| A round limit sent a cheap decision to the owner | `2026-12-07-approval-round-limit-sends-a-cheap-decision-to-the-owner.md` |
| Test infrastructure that needs app secrets fails in an agent's box | `2026-12-09-compose-postgres-needs-the-app-secrets.md` |
| Instruction files one CLI loads are not loaded by the other (Codex vs Claude Code) | `2026-12-11-codex-team-lead-does-not-see-the-editing-rule.md` |
| Instructions assumed one shell; the machine had another | `2026-12-06-claude-md-assumes-powershell.md` |

## 7. Options weighed, and fallbacks

| Option | What it is | Why not chosen | Source |
|---|---|---|---|
| Cezar | Runs the subscription CLIs; YAML workflows, human gates, cron, mobile UI | Worktrees only, no containers; young (v0.21); arm64 unverified. **Fallback** if the slim HQ is slow to build | `jz-hub: archive/2026-12/02-research/factory-frameworks-research-2026-12-13.md#3-recommendation` |
| Hatchet | Durable tasks that replay without re-running finished steps; built-in GitHub webhooks; concurrency keys | Needs Postgres; steps are code. **Fallback** if Mastra's durability is not enough | `jz-hub: archive/2026-12/02-research/workflow-engines-research-2026-12-13.md#3-a-general-engine-with-cli-steps-or-the-tools-built-for-coding-agents` |
| Multica | A daemon runs the CLIs; issue assignment, autopilots, review gates | Its own board; Postgres heavy on a Pi; built for teams | `jz-hub: archive/2026-12/02-research/factory-frameworks-research-2026-12-13.md#2-candidates` |
| GitHub Actions with claude-code-action | The clearest fit with the terms | Required reviewers work only on public repositories on Free, Pro and Team; queued self-hosted jobs cancelled after 24 hours; loops awkward | `jz-hub: archive/2026-12/02-research/workflow-engines-research-2026-12-13.md#3-a-general-engine-with-cli-steps-or-the-tools-built-for-coding-agents` |
| Hermes Agent | An always-on agent with webhooks, cron, chat, Kanban | No deterministic flows; its defaults borrow Claude logins in ways the terms forbid. At most a chat front door later | `jz-hub: archive/2026-12/02-research/hermes-agent-research-2026-12-13.md#4-verdict` |
| Temporal, Inngest, n8n, Prefect, DBOS, Trigger.dev | General engines | Too heavy, 2-hour step cap and SSPL, shell node off, Python only, proprietary UI, heavy self-host | `jz-hub: archive/2026-12/02-research/workflow-engines-research-2026-12-13.md#3-a-general-engine-with-cli-steps-or-the-tools-built-for-coding-agents` |
| An engine of the factory's own | The paused core design | Mastra already does most of it | `jz-hub: archive/2026-12/01-direction/factory-core-design-2026-12-13.md` |

## 8. Open questions

- **Does the direction work end to end on the Pi?** The spike decides: one workflow, an agent step in Docker on a `setup-token` token, a webhook route, the keeper's push, an approval that survives a reboot. Its test subject is a throwaway repository, never a real product (`jz-hub: archive/2026-12/01-direction/factory-mastra-direction-2026-12-13.md#the-spike`). With decision 15, it should run the factory's own example workflow set.
- **Mastra on the Pi 5 (arm64),** and how long a step takes to re-run after a crash (same section).
- **How GitHub reaches the Pi:** Tailscale Funnel, Cloudflare Tunnel or polling (`jz-hub: archive/2026-12/01-direction/factory-mastra-direction-2026-12-13.md#open-questions`).
- **Studio or a phone view** (same).
- **Codex's place** beside Claude (same).
- **Which book decisions and chapters stand.** The rewrite after the spike decides (same).
- **The workflow format:** TypeScript packages, or YAML built into Mastra workflows at load. **(owner, after the archive)**
- **How a finished commit reaches the Git keeper** now that the book's mailbox is mostly gone: keep D47's bundle, or another way (`jz-hub: archive/2026-12/03-book/06-reporting-and-enforcement.md#how-code-moves`).
- **Login slots or the headless token** as the default; the book left it to spike S1 (`jz-hub: archive/2026-12/03-book/21-spikes.md`).
- **The queue across projects:** how one subscription's windows are shared fairly, and how the limit is detected in the CLI's output (`jz-hub: archive/2026-12/01-direction/factory-mastra-direction-2026-12-13.md#what-mastra-replaces-in-the-book`).
- **Securing intake and Studio:** both are open without authentication by default (`jz-hub: archive/2026-12/02-research/workflow-engines-research-2026-12-13.md#1-mastra`).
- **Which book infrastructure choices still hold:** the secrets store, the notification channel, the dead-man check. Not re-confirmed since the direction.
- **The approve link's time-out with a default:** "a little glue"; its shape is not designed (`jz-hub: archive/2026-12/01-direction/factory-mastra-direction-2026-12-13.md#what-mastra-replaces-in-the-book`).
- **A destructive-command guard for agents** was recommended, not decided (`jz-hub: archive/2026-12/01-direction/factory-mastra-direction-2026-12-13.md#recommended-not-yet-decided`).
