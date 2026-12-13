# Hermes Agent as the factory's base: research

Research done on 13 December 2026 by a research agent of the factory design session, for the owner. Nothing here is a rule. The owner asked whether Hermes Agent (Nous Research), which is open source, extensible and built to run 24/7, could be the factory. Read it beside [the factory frameworks research](factory-frameworks-research-2026-12-13.md) and [the workflow engines research](workflow-engines-research-2026-12-13.md).

**Method.** A shallow clone of [NousResearch/hermes-agent](https://github.com/NousResearch/hermes-agent) at main `05862f9`, committed on 2026-12-13. The docs quoted are the repository's own docs source (`apps/docs/content/en/...`), which [hermesagent.com/docs](https://hermesagent.com/docs) serves; hermes-agent.nousresearch.com/docs redirects there. Star counts come from a GitHub search provider, because the GitHub API was blocked in that session. Anything not confirmed is marked **(unverified)**.

## 1. What it is

| Area | What it has (from the docs) |
|---|---|
| Core | A Python agent loop, `AIAgent` (`run_agent.py`): prompt building, provider resolution, tool dispatch.<br>It is reached through the CLI and TUI, a desktop app, the **Gateway** (a long-running daemon), an OpenAI-compatible API server on port 8642, ACP (editors can use Hermes as their agent), a batch runner, or as a Python library |
| Tools and toolsets | Terminal, files, code execution, web, browser, vision, an MCP client, `delegate_task`, `cronjob_manage`, `kanban_*`, memory, `skill_manage`.<br>Terminal backends: `local`, `docker`, `ssh`, `modal`, `daytona`, `vercel_sandbox`, plus plugin backends (singularity, bubblewrap) |
| Skills | Markdown skills, bundled or optional; the agent writes and improves its own skills ("self-improving").<br>Bundled ones include `claude-code`, `codex`, `github`, `test-driven-development`, `requesting-code-review`, `sdlc-review` and `systematic-debugging` |
| Memory | MEMORY.md and USER.md, session search, and memory-provider plugins such as Honcho |
| Extensions | Plugins for model providers, platforms, memory, delegation strategies, terminal backends, cron providers and the dashboard.<br>Four hook systems: gateway hooks, plugin hooks, shell hooks, and outbound signed webhooks.<br>A plugin catalog of **3,066 entries**, mostly community-made |
| Gateways | Telegram, Slack, Discord, Signal, WhatsApp, Matrix, Mattermost, Teams, email, SMS, ntfy, IRC, A2A and more, plus an inbound **webhook** adapter |
| Scheduling | A built-in cron (`~/.hermes/cron/jobs.json`). Jobs can carry skills and a model of their own.<br>A **no-agent mode** runs a script with "zero LLM involvement".<br>Missed runs catch up within a grace window, and unfinished runs are reconciled after a restart |
| Loops | `/loop` repeats on a timer. `/goal` repeats until a judge model says the goal is met (a "Ralph loop") |
| Subagents | `delegate_task` runs up to 10 children in parallel.<br>Children "keep a durable record in `state.db`, so `continue` works after a gateway restart, a hard kill or a PC crash".<br>`delegation.auto_resume` restarts children after a usage limit resets |
| Kanban | A durable SQLite board (`~/.hermes/kanban.db`) with the states `triage`, `todo`, `ready`, `running`, `blocked`, `review`, `done`.<br>Links between parent and child cards gate the work.<br>A dispatcher loop starts one worker process per card, dispatches reviews, and lets humans block and unblock cards |
| Running 24/7 | `hermes gateway install` sets up a user service; `sudo hermes gateway install --system` a systemd service at boot. A Docker image is published "as a persistent gateway". State is kept in SQLite |

## 2. Models, and the subscription constraint

It supports 35 and more providers: OpenRouter, Anthropic (with an API key), the OpenAI API, Bedrock, Vertex, DeepSeek, Ollama, LM Studio, any custom endpoint, and Nous Portal, Nous's own paid subscription and its "recommended way". **It has four ways to reach Claude or ChatGPT on a subscription, and they are not equally acceptable:**

| Path | How it works (checked in code and docs) | Within the terms? |
|---|---|---|
| **A. The built-in `anthropic` provider with OAuth** | `hermes model` → Anthropic OAuth. By default it **borrows Claude Code's `~/.claude/.credentials.json` and refreshes that token itself**; the default setting is `auth.adopt_external_logins: true`.<br>The code sends `user-agent: claude-code/<ver> (external, cli)`, `x-app: cli` and a "You are Claude Code, Anthropic's official CLI for Claude." system prefix (`agent/anthropic_adapter.py`).<br>It renames tools because "Anthropic's OAuth billing classifier fingerprints certain Hermes tool schemas… as a third-party app".<br>Its docs: "routes as Claude Code… **only works on a Claude Max plan with purchased extra usage credits** — the base Max allowance is never consumed by Hermes"; "Claude Pro subscribers cannot use this path" | **No.** A third-party harness that poses as Claude Code and stores and refreshes Claude.ai tokens. [Anthropic's legal page](https://code.claude.com/docs/en/legal-and-compliance) says developers "may not collect, store, or intermediate Claude.ai credentials or session tokens — sign-in to a Claude account must complete through Anthropic's own flow". It also bills only extra usage |
| **B. The official plugin `claude-subscription-directsdk` (experimental)** | It "drives the unmodified official Claude Code executable as a request-scoped model client".<br>But Hermes keeps "its normal agent loop, tools", and the plugin points `ANTHROPIC_BASE_URL` at a **loopback relay** that holds the bearer token in memory and rewrites request bodies.<br>Its catalog entry: every turn is "billed against your Claude subscription's Agent SDK allowance" | **Grey, leaning no.** The binary is unmodified, but this is in effect a third-party product's reasoning loop on the subscription, with credentials passing through the relay. The billing is **(unverified)** |
| **C. The bundled `claude-code` skill: Hermes runs `claude -p` through its terminal tool** | "Delegate coding tasks to Claude Code… via the Hermes terminal", for example `terminal(command="claude -p '…' --allowedTools 'Read,Edit' --max-turns 10", workdir=…)`.<br>It supports `--output-format json` and `stream-json`, `--resume` and `--json-schema`; a second mode drives an interactive session through tmux.<br>The login is `claude`'s own: "run `claude` once to log in… `claude setup-token`" | **Yes.** The allowed path: the unmodified binary under the owner's own login, started by a script. The same holds for the `codex` skill (`codex exec`, run with `pty=true`) |
| **D. Codex** | **The provider path:** the `openai-codex` provider runs Hermes's own loop on a ChatGPT login; it stores its own login in `~/.hermes/auth.json` and can import `~/.codex/auth.json`.<br>**The app-server runtime** (optional) hands turns to the official `codex app-server`, which "reads `~/.codex/auth.json`" after the owner runs `codex login`; "terminal commands, file edits, sandboxing… execute inside Codex's runtime" | **The provider path is grey:** a third-party loop on a ChatGPT login, not documented as allowed.<br>**The app-server runtime** stands where Cezar stands: the official binary with its own login |

**No native Claude Code lane.**

- There is no ACP client for Claude Code; only `copilot-acp` exists.
- The Kanban docs: "Wiring a non-Hermes CLI tool (Codex CLI, Claude Code CLI…) as a kanban worker lane is *not yet a paved path*". An earlier Codex PR (#19924) was closed unmerged.
- So a Hermes worker, running on its own model, has to call `claude -p` through the terminal.

**Required configuration if Hermes is adopted:**

- Set `auth.adopt_external_logins: false`.
- Never configure the `anthropic` OAuth provider.
- Do not install the directsdk plugin.

Otherwise Hermes refreshes Claude Code's single-use rotating refresh token, which breaks the CLI's own login: "whichever refreshes first invalidates the other's copy".

## 3. Fit as the factory's base

| Need | Hermes |
|---|---|
| GitHub events | A webhook adapter on port 8644: `signature: github` HMAC, `events` and `filters`, prompt templates, `skills`, `deliver: github_comment`, and `coalesce` to debounce. A route can also fire an existing cron job |
| A generic webhook (a monitoring alert) | Yes, with HMAC, Standard Webhooks headers and `deliver_only`. The docs warn: "Authenticated does not mean trusted" |
| Schedule | Yes: cron, including jobs that only run a script, with no agent |
| Backlog.md, or watching files | **No file watcher.** Either a GitHub `push` webhook filtered to `backlog/**`, or a cron script job |
| Multi-step playbooks | **No deterministic workflow engine.** Playbooks are skills, run by an agent that decides freely, plus `/goal` loops, Kanban dependency chains (decompose → implement → review → PR) and review gates. "Repeat until the check passes" and "repeat per item" are left to the model or to cards |
| A human approval that waits hours and survives a restart | Approval of dangerous commands waits only 300 seconds (`timeout: 300`), and webhook sessions use `unattended_mode: deny`.<br>A durable approval is a **`blocked` Kanban card** in SQLite, unblocked by a human with `hermes kanban unblock`, or `/kanban` from chat or the dashboard. It works, but as a card state, not a typed approval step |
| Isolation | A Docker terminal backend (and SSH, Modal, Daytona), docs for an egress proxy, and Git worktrees. Running `claude` inside the Docker backend needs a custom image and the token passed through **(details unverified)** |
| Git and PRs | The `github` skill and `gh`. In the Kanban docs: "GitHub PR = upstreamable artifact" |
| Watching and approving | Telegram, Slack, Discord and others, plus a web dashboard and the desktop app |
| Linux, arm64, the Pi 5 | `install.sh` on x86_64 and aarch64 (glibc, systemd); Docker images for amd64 and arm64.<br>Needs 1 GB of memory at least, 2 to 4 GB recommended, and 1 to 2 CPU cores; the `claude` and `codex` processes come on top.<br>Not tested on a Pi **(unverified)** |
| License | MIT, with a notice not to reuse Nous's Google OAuth client ID. GitHub shows it as "Other" |
| Popularity and activity | **271.5k stars, 62.3k forks**; about 55.8k open issues and PRs together.<br>Created 2025-07-22, last pushed 2026-12-13 |
| Releases | Weekly CalVer releases through 2026, then 0.21 to 0.23.6, then **v1.0.3 on 2026-12-12**, with daily canaries. v1.0.3 "rolls up ~372 PRs… 1,660 non-merge commits" |
| Maturity | Huge and very fast-moving, with about 31k files. Expect churn and a large surface |

## 4. Verdict

**Can Hermes be the factory? Partly.**

- **Where it is strong:** as the always-on event receiver and chat cockpit. Webhooks, cron, Telegram, a durable Kanban board and a systemd daemon are all good.
- **When it stays within the terms:** only if it hands coding work to the unmodified `claude -p` and `codex exec` (or `codex app-server`) under the owner's own logins, with paths A and B and Hermes's Codex login turned off.

**Its own "brain" must run on something other than the Claude subscription:**

- **OpenRouter** with a cheap model that can call tools (DeepSeek V4, Gemini Flash).
  - Pay per token; likely a few dollars a month if the brain only routes and dispatches **(an unverified estimate)**.
  - Set a spending cap on the key.
- **A Nous Portal subscription:** price **(unverified)**.
- **A local model:** the docs ask for a context window of at least 64K with tool calling. That is not realistic on a Pi.

**The risks of a separate brain:**

- A model that is not deterministic decides the flow, and a cheap model can run a playbook's steps in the wrong order.
- Webhook payloads open a path for prompt injection into an agent that has a terminal.
- Every Kanban card costs brain tokens, on top of the subscription runs.
- Its defaults pull towards the paths the terms forbid: logins are borrowed by default, and the docs recommend OAuth for Claude Max.

| Option | Safe on subscriptions? | Triggers | Playbooks and gates | Isolation | Pi and running it | The owner still builds |
|---|---|---|---|---|---|---|
| **Hermes Agent** | Only through `claude -p` and `codex` in the terminal. Its built-in Claude OAuth is **not** allowed; its brain needs an API key or another model | GitHub and generic webhooks, cron, chat; no file watcher | Agent-driven: skills, `/goal`, Kanban, block and unblock; no deterministic workflows | Docker and SSH backends, worktrees | arm64 works, 1 to 4 GB; very high churn | A skill or Kanban lane that runs Claude and Codex, the playbook skills, a Backlog.md bridge, a runner image, a safe login configuration, a budget for the brain |
| GitHub Actions with claude-code-action, on a self-hosted runner | Yes, the clearest | GitHub events, schedules, `push` paths, `repository_dispatch` | Deterministic YAML jobs; environment approvals, **but only on public repositories on the Free, Pro and Team plans** (see [the workflow engines research](workflow-engines-research-2026-12-13.md#3-a-general-engine-with-cli-steps-or-the-tools-built-for-coding-agents)) | An ephemeral runner container | The runner works on arm64 | A runner image, a dispatcher, an alert bridge, a Codex step |
| Cezar | Yes: the official CLIs, under their own login | GitHub (polled), cron, an HTTP API | YAML workflows, `gate.human`, CI waits | A worktree only | arm64 (unverified) | Containers, a Backlog.md trigger, an alert webhook |
| Multica | Yes: its daemon runs the CLIs | Issue assignment, cron, webhooks | Skills and squads, review gates | A daemon on the host (unverified) | Postgres; arm64 images | Mapping Backlog.md onto its own board |

**Bottom line.**

- **As an always-on assistant and chat cockpit,** Hermes is the richest of the four.
- **As a factory, it falls short:**
  - no deterministic playbooks;
  - no typed approval gates;
  - no native Claude Code lane;
  - its defaults invite exactly the subscription routing that Anthropic forbids.
- **The fit:** a reasonable **front door** (alerts to Telegram, triage by chat) in front of the engine that does the coding runs. Not a better core.

**If it is trialled:** start with `auth.adopt_external_logins: false` and an OpenRouter key with a spending cap.

**Sources**, all checked 2026-12-13:

- **The repository** ([NousResearch/hermes-agent](https://github.com/NousResearch/hermes-agent)) and its docs source:
  - `integrations/providers.md`;
  - `user-guide/security.md#borrowed-cli-logins`;
  - the bundled `claude-code` skill's page;
  - `user-guide/features/` (codex-app-server-runtime, kanban, kanban-worker-lanes, delegation, cron);
  - `user-guide/messaging/webhooks.mdx`;
  - `user-guide/docker.md`;
  - `getting-started/platform-support.md`;
  - `agent/anthropic_adapter.py`.
- **Pages:**
  - [providers](https://hermesagent.com/docs/integrations/providers);
  - [releases](https://github.com/NousResearch/hermes-agent/releases);
  - [the directsdk plugin](https://github.com/NousResearch/hermes-official-plugins/tree/main/claude-subscription-directsdk);
  - [Anthropic's legal and compliance page](https://code.claude.com/docs/en/legal-and-compliance).
