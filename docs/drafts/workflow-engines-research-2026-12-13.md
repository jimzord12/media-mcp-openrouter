# General workflow engines as the factory's engine: research

Research done on 13 December 2026 by a research agent of the factory design session, for the owner. Nothing here is a rule. It follows [the factory frameworks research](factory-frameworks-research-2026-12-13.md), which looked only at tools built for coding agents. This one looks at **general-purpose workflow engines**, where an agent is just one step that starts the official `claude -p` or `codex exec` program. The owner's question was "Can we not use, for example, Mastra AI?"

**Method.** Docs pages read live; engine repositories shallow-cloned to read their license files, arm64 build settings and last commit dates. Star counts are left out because GitHub's pages and API were blocked in that session. Anything not confirmed is marked **(unverified)**.

## 1. Mastra

**Short answer: yes, used one way.** A Mastra workflow step's `execute` is ordinary TypeScript, so it can start `claude -p` or `codex exec` as a child process. Mastra's own agents and model calls, which need API keys, are not used.

| Question | Finding (checked 2026-12-13) |
|---|---|
| **Building blocks** | `.then`, `.parallel`, `.branch` (every true condition runs), `.dountil` and `.dowhile`, `.foreach` (with a `concurrency` option, default 1), `.map`, nested workflows, `.sleep` and `.sleepUntil`, `bail()` ([control flow](https://mastra.ai/docs/workflows/control-flow)) |
| **Human approval** | `suspend(payload)` inside a step, then `resume({step, resumeData})` from code or over HTTP (`POST /api/workflows/:id/resume`). Typed by `suspendSchema` and `resumeSchema`; `bail()` handles a rejection. "Snapshots… persist across deployments and application restarts" ([suspend and resume](https://mastra.ai/docs/workflows/suspend-and-resume)) |
| **Storage** | libSQL by default, a single SQLite file; Postgres, MongoDB, D1, Upstash, DynamoDB and others are supported. Snapshots go in a `workflow_snapshots` table. `@mastra/libsql` 1.34.0 ships a `linux-arm64-gnu` binary on npm |
| **A suspended run, across a reboot** | **Survives**: it is a stored snapshot, resumed by `runId` |
| **A step running at a crash or reboot** | **Re-runs from the step's start**, not from the middle ([restarting active runs](https://mastra.ai/docs/workflows/overview#restarting-active-workflow-runs), [workers](https://mastra.ai/docs/deployment/workers)).<br>`restartAllActiveWorkflowRuns()` and the `startWorkers()` recovery loop (a scan every 60 seconds, a 15-second run lease) restart "from the last active step".<br>The docs: "A step can run more than once… make steps with side effects idempotent".<br>Without recovery configured, runs can stay stuck in "running" after a crash. So call `restartAllActiveWorkflowRuns()` at boot, or run the recovery loop |
| **Long steps (30 to 90 minutes)** | No step-duration cap found. The lease is renewed from the event loop, which a child process does not block. A crash mid-step repeats the agent run, so each run needs its own worktree and branch name |
| **Triggers** | **Cron** is built in (a `schedule` field with a time zone and pause and resume), but best-effort: "Skipped occurrences aren't automatically replayed".<br>**An HTTP API** creates, starts, resumes and lists runs.<br>**No generic inbound webhook trigger.** GitHub and alert webhooks need a small custom route (`registerApiRoute`) that starts a run |
| **UI** | Studio (`mastra dev`, or `mastra build --studio`): each workflow as a graph with live step status, run history, runs with custom input, and a Schedules view. "Without authentication, Studio and all API routes are publicly accessible"; Simple Auth and JWT are free in production |
| **Workflows from data** | "Dynamic workflows": JSON definitions kept in storage and managed through `POST /api/stored/workflows`.<br>**Beta**: "Breaking changes may occur without a major version bump".<br>They can call only agents, tools and workflows registered on the instance.<br>No native YAML; a YAML-to-JSON step would do |
| **Self-hosting, arm64** | A plain Node server (Hono and other adapters), under Docker or PM2. Node plus libSQL, so nothing blocks arm64 **(a Pi 5 run is unverified)** |
| **License** | **Apache-2.0**, except any `ee/` folder, which is under the Mastra Enterprise License v2.0: source-available, with no production use without a written agreement and a key ([license](https://mastra.ai/docs/license)).<br>The enterprise-only features are RBAC, FGA, Agent Builder and a Studio sign-in screen with third-party SSO.<br>**Workflows, storage, Studio with Simple Auth or JWT, and schedules are all Apache-2.0** |
| **Activity** | Last commit 2026-12-13; `@mastra/core` 1.89.0, releasing almost daily, so expect churn. `@mastra/temporal` (Mastra workflows on Temporal) is "Experimental… not ready for production"; `@mastra/inngest` exists too |

**Claude providers for Mastra and the AI SDK, against the terms.** Avoid all three:

- **`@mastra/claude`** wraps the Claude Agent SDK, and its README says "Set `ANTHROPIC_API_KEY`". That is API billing, so it fails the subscription constraint.
- **`@mastra/acp`** runs an agent over ACP. Its example uses `command: 'claude', args: ['--acp']` **(unverified that the official CLI has that flag)**. ACP adapters are built on the Agent SDK, which is the grey path.
- **`ai-sdk-provider-claude-code`** (ben-vargas, MIT, 4.6.1, last commit 2026-12-08).
  - **What it is:** an "AI SDK Provider for Claude Agent SDK". It runs the Agent SDK with a bundled Claude Code CLI and authenticates with `claude auth login`, so it uses the subscription. It calls itself an "unofficial community provider".
  - **Under [Anthropic's legal page](https://code.claude.com/docs/en/legal-and-compliance)** ("Developers building products or services… including those using the Agent SDK, should use API key authentication"): personal use is **grey**; offering it to others is not allowed.
- **The safe pattern:** a step that starts the unmodified `claude -p --output-format stream-json`. That is the "unmodified Claude Code binary" case the terms allow.

## 2. Other general engines

| Engine | TypeScript | Human wait that survives a restart | A long CLI step | Triggers | Own UI | Self-host, arm64 | License | Last commit |
|---|---|---|---|---|---|---|---|---|
| **Mastra** | Yes | Yes (`suspend` and `resume`, stored as a snapshot) | Yes; it re-runs from the step's start after a crash | Cron (best-effort), HTTP; webhooks through a custom route | Studio | Node and a SQLite file; arm64 likely | Apache-2.0, `ee/` source-available | 2026-12-13 |
| **Temporal** | A TS SDK, with a deterministic sandbox for workflow code | Yes: signals or updates with `condition()`; the most robust | Yes: activities with start-to-close and heartbeat timeouts | Schedules, a client API; webhooks need a receiver of your own | Web UI | Docker Compose (Postgres and Elasticsearch) or the CLI dev server; arm64 images built in CI | MIT | 2026-12-12 |
| **Inngest** | Yes | Yes: `step.waitForEvent` with a required timeout (such as "7d") | **A step is capped at 2 hours**; it calls your HTTP endpoint for each step | Events over HTTP, cron | Dashboard | `inngest start` single binary, SQLite by default; arm64 binaries | **SSPL-1.0**, with an Apache-2.0 grant after 3 years | 2026-12-11 |
| **Trigger.dev v4** | Yes | Waitpoint tokens (`wait.forToken`, completed by a POST). **Self-hosted has no checkpoints**, so a wait keeps its run alive; survival across a restart **unverified** | Yes, no cap; each run in its own container (good isolation), but the CLI must be baked into the image | Cron, HTTP and SDK | Dashboard | Docker: a web app with Postgres and Redis, plus a worker; ARM supported; the heaviest to run | Apache-2.0 | 2026-12-13 |
| **Hatchet** | Yes (TS, Python, Go SDKs) | Yes: durable tasks with `ctx.waitForEvent` and durable sleep; "replay… without re-running any of the previous steps" | Yes: the execution timeout (default 60 s) can be set and refreshed | Cron, events, **built-in inbound webhooks with a GitHub guide** | Dashboard | `hatchet server start` or the single-image Hatchet Lite, with Postgres; arm64 images | MIT | 2026-12-12 |
| **Restate** | Yes | Yes: awakeables and workflow promises, completed over HTTP | Probably; its timeouts for long handlers **unverified** | HTTP ingress, delayed calls (no cron found) | UI on port 9070 | A single binary with no dependencies; Linux arm64 build | **BSL 1.1**: own use and internal deployments explicitly allowed | 2026-12-11 |
| **DBOS** | Yes (a library over Postgres) | Yes: `DBOS.recv(topic, timeout)` | Yes | Scheduled workflows, your own HTTP | **The Conductor UI is proprietary and needs a license key to self-host** | A library and Postgres | MIT (the library) | 2026-12-11 |
| **Windmill** | TS on Bun, Python, Bash scripts | Yes: approval or suspend steps with resume URLs, an approval page, a set number of approvers, a timeout | Yes (Bash steps) | Webhooks per script or flow, schedules | A full IDE and run UI | Docker (Rust and Postgres); amd64 and arm64 | AGPLv3 source; **the Community Edition images include proprietary code** (free to use, no reselling) | 2026-12-13 |
| **n8n** | A JSON graph, JS code nodes | Yes: the Wait node "offloads the execution data to the database"; resumed by a webhook or a form | **The Execute Command node is "disabled by default from n8n 2.0"**, and runs inside the n8n container | Webhooks, cron, many app triggers | Editor | Docker; amd64 and arm64 | Sustainable Use License (fair-code), plus `.ee.` files | 2026-12-13 |
| **Kestra** | YAML flows (a Java engine) | Yes: `Pause` with a timeout and inputs on resume, through the API | Yes (Shell tasks) | Webhook, schedule, flow triggers | A full UI | Docker (JVM and Postgres); arm64 | Apache-2.0 (Enterprise is a separate product) | 2026-12-13 |
| **Prefect** | **Python only** | `pause_flow_run` and `suspend_flow_run(wait_for_input=…)` | Yes | Deployments, schedules, automations | UI | A server and Postgres | Apache-2.0 | 2026-12-12 |
| **GitHub Actions** | YAML | Required reviewers on environments, but **on the Free, Pro and Team plans "only available for public repositories"**; a gate waits at most 30 days | A self-hosted runner's job runs up to 5 days | Every GitHub event, `schedule`, `repository_dispatch` | GitHub | Self-hosted runners, arm64 supported | — | — |

Dagger was skipped: it runs container pipelines and has no waits, so it is not a workflow engine in this sense.

**Sources**, all checked 2026-12-13:

- **Inngest:** [self-hosting](https://www.inngest.com/docs/self-hosting), [usage limits](https://www.inngest.com/docs/usage-limits/inngest), [waitForEvent](https://www.inngest.com/docs/reference/functions/step-wait-for-event).
- **Trigger.dev:** [self-hosting](https://trigger.dev/docs/self-hosting/overview), [wait for token](https://trigger.dev/docs/wait-for-token).
- **Hatchet:** [self-hosting](https://docs.hatchet.run/self-hosting), [durable execution](https://docs.hatchet.run/home/durable-execution), [webhooks](https://docs.hatchet.run/home/webhooks), [concurrency](https://docs.hatchet.run/v1/concurrency.md), [timeouts](https://docs.hatchet.run/home/timeouts).
- **Temporal:** [deployment](https://docs.temporal.io/self-hosted-guide/deployment), [message passing](https://docs.temporal.io/develop/typescript/message-passing).
- **Restate:** [awakeables](https://docs.restate.dev/develop/ts/awakeables), [installation](https://docs.restate.dev/installation).
- **DBOS:** [workflow communication](https://docs.dbos.dev/typescript/tutorials/workflow-communication), [Conductor self-hosting](https://docs.dbos.dev/conductor/self-hosting/hosting-conductor).
- **Windmill:** [flow approval](https://www.windmill.dev/docs/flows/flow_approval).
- **n8n:** [Execute Command](https://docs.n8n.io/integrations/builtin/core-nodes/n8n-nodes-base.executecommand/), [Wait](https://docs.n8n.io/integrations/builtin/core-nodes/n8n-nodes-base.wait/).
- **Kestra:** [flowable tasks](https://kestra.io/docs/workflow-components/tasks/flowable-tasks).
- **Prefect:** [interactive workflows](https://docs.prefect.io/v3/advanced/interactive).
- **GitHub Actions:** [deployments and environments](https://docs.github.com/en/actions/reference/workflows-and-actions/deployments-and-environments), [limits](https://docs.github.com/en/actions/reference/limits).
- **The rest:** license texts and arm64 build settings were read from each repository's `LICENSE` file and CI configuration.

## 3. A general engine with CLI steps, or the tools built for coding agents?

**A correction to the first report.** It proposed GitHub environments with required reviewers as the factory's approval step. On the Free, Pro and Team plans, required reviewers work only on public repositories. And a job waiting for a self-hosted runner is cancelled after 24 hours in the queue, which works against queueing around usage windows.

**What the owner would build in each case:**

| Piece | GitHub Actions with claude-code-action | Cezar | Multica | A general engine (Mastra or Hatchet) with CLI steps |
|---|---|---|---|---|
| The agent step (start the CLI, stream its log, read the result) | Provided | Provided | Provided | **Build** a `runAgent({cli, prompt, skill, repo})` helper, about 200 lines |
| A worktree or container per run | The runner (an ephemeral container) | A worktree only | A daemon on the host | **Build**: `git worktree` or `docker run` per run |
| Git and PR plumbing | Provided | Provided | Provided | **Build**, with `gh` CLI calls |
| A human approval that survives a restart | Public repositories only (above), or a PR review | `gate.human` | Review gates | **Built in** (`suspend`, `waitForEvent`); add a notifier and an approve link |
| Loops, branches, one pass per item, repeat until a check passes | Awkward in YAML | Retries and checks | Limited | **Built in** |
| Queueing around usage windows | Concurrency groups only | Partly | — | **Build**, from the built-in pieces: Mastra's `foreach` concurrency plus `sleepUntil(reset)` when the CLI stops on its limit; Hatchet's concurrency keys plus durable sleep |
| Event intake (issue, PR comment, Backlog.md push, alert, cron) | Native, except alerts (`repository_dispatch`) | GitHub polling, cron, HTTP | Webhooks, cron | Cron is built in; **build** a webhook route (Mastra), or use Hatchet's built-in webhooks; Backlog.md through a GitHub push webhook filtered on `backlog/**` |
| UI | GitHub | Mobile web | A board | Studio or the Hatchet dashboard (runs, not code review) |

**Recommendation:**

1. **Mastra as the engine, with a thin "CLI step" library of the owner's own.**
   - **Why:**
     - TypeScript, and Apache-2.0 for everything needed.
     - Every building block asked for, `foreach` concurrency and `dountil` included.
     - Suspended runs survive a reboot, and Studio shows the runs.
     - One Node process on a SQLite file, which suits a Pi 5.
     - It answers the owner's question directly.
   - **The limits to accept:**
     - a step interrupted by a crash re-runs from its start (enable the recovery loop, or call `restartAllActiveWorkflowRuns()` at boot);
     - cron is best-effort;
     - there is no built-in webhook intake;
     - JSON workflows are beta;
     - releases come very fast.
   - **Agents only as started CLIs,** never through `@mastra/claude` or the AI SDK's Claude Code provider.
2. **Hatchet, if durability matters more than lightness.**
   - **Why:**
     - MIT.
     - Durable tasks replay without re-running finished steps, and durable event waits.
     - Built-in GitHub webhooks.
     - Concurrency keys that suit queueing around usage windows.
     - A dashboard, and arm64 images.
   - **Cost:** Postgres (Hatchet Lite is one container), and steps are code (the TS SDK), not data.
3. **The others:**
   - **Temporal** is the most robust and the heaviest. Its discipline of deterministic workflow code is too much for one person.
   - **Not recommended:**
     - Inngest: a 2-hour step cap, and SSPL;
     - n8n: its shell node is off by default and runs inside its own container;
     - Prefect: Python only;
     - DBOS: its UI is proprietary;
     - Trigger.dev: heavy to self-host, with no checkpoints when self-hosted.

**Does a general engine beat the tools built for coding agents?**

- **For a fast start, no.** Cezar already has worktrees, PRs, gates and cron.
- **For the owner's own playbook language, yes.** It wins on:
  - durable human waits on private repositories;
  - real loops and branches;
  - queueing at the engine level.
- **The cost** is about one to two weeks of plumbing **(an estimate)**: the agent step, the worktree or container, PRs, intake routes and the usage-window queue.
- **A pragmatic hybrid:** GitHub events come in through webhooks to a Mastra (or Hatchet) route, and each agent step runs as `docker run … claude -p` in a fresh worktree.
