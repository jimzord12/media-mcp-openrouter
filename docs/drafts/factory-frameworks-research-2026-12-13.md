# Factory frameworks on subscriptions: research

Research done on 13 December 2026 by a research agent of the factory design session, for the owner. Nothing here is a rule. It asks:

- whether a "software factory" (a server that runs coding agents unattended and reacts to events) can run on subscriptions rather than API keys;
- which open-source projects already do most of it.

**Method.** The official docs were read live. Each repository was shallow-cloned for its last commit date, license and README, and star counts were taken from its GitHub page; the GitHub REST API was blocked in that session. Anything not confirmed is marked **(unverified)**. Policies change: re-check the quoted pages before relying on them.

## 1. Terms of service

### Anthropic (Claude Code on Pro, Max or Ultra)

**What the documents say:**

- **[Consumer Terms](https://www.anthropic.com/legal/consumer-terms), §3** (effective 8 October 2025) forbid access "through automated or non-human means, whether through a bot, script, or otherwise", except "via an Anthropic API Key or where we otherwise explicitly permit it".
- **The Claude Code docs give that permission for the CLI.** [Authentication](https://code.claude.com/docs/en/authentication), on `claude setup-token`: "For CI pipelines, scripts, or other environments where interactive browser login isn't available, generate a one-year OAuth token… This token authenticates with your Claude subscription and requires a Pro, Max, Ultra, Team, or Enterprise plan."
- **The GitHub Action.** [GitHub Actions](https://code.claude.com/docs/en/github-actions): `CLAUDE_CODE_OAUTH_TOKEN` is "an OAuth token that authenticates with your Claude subscription", and "If you authenticate with an OAuth token, runs use your Claude subscription instead of API billing."
- **[Legal and compliance](https://code.claude.com/docs/en/legal-and-compliance):**
  - "OAuth authentication is intended exclusively for purchasers of Claude Free, Pro, Max, Ultra… and is designed to support ordinary use of Claude Code and other native Anthropic applications."
  - "Developers building products or services… including those using the Agent SDK, should use API key authentication… Anthropic does not permit third-party developers to offer Claude.ai login… or to route requests through Free, Pro, Max, or Ultra plan credentials on behalf of their users."
  - "Nor does it prevent an end user from signing in to the unmodified Claude Code binary with their own Claude subscription, including where a platform hosts Claude Code."
  - "Advertised usage limits for Pro, Max, and Ultra plans assume ordinary, individual usage of Claude Code and the Agent SDK."
- **[Agent SDK overview](https://code.claude.com/docs/en/agent-sdk/overview):** "Unless previously approved, Anthropic does not allow third party developers to offer claude.ai login or rate limits for their products, including agents built on the Claude Agent SDK."
- **Anthropic's own unattended features run on the subscription.** [Cloud scheduled tasks](https://code.claude.com/docs/en/routines) (formerly "routines") are on Pro, Max and Ultra. Their triggers are a schedule, an API call (HTTP POST) and GitHub events, and they "draw down subscription usage the same way interactive sessions do".
- **Context, from the press, not primary:**
  - [The Register, 20 February 2026](https://www.theregister.com/2026/02/20/anthropic_clarifies_ban_third_party_claude_access): Anthropic stated the ban on third-party harnesses on 19 February 2026.
  - Since 4 April 2026, third-party harnesses such as OpenClaw bill "extra usage" instead of the plan's limits.

**Verdict for Claude:**

| Status | What |
|---|---|
| Clearly allowed | The official, unmodified `claude` binary on the owner's own server, for the owner's own repositories, started by scripts, CI or events. That covers interactive use, `claude -p`, and `CLAUDE_CODE_OAUTH_TOKEN` from `setup-token`. The same goes for claude-code-action with the OAuth token, and for Anthropic's cloud scheduled tasks |
| Grey | **24/7 parallel fleets:** limits "assume ordinary, individual usage", so throttling or enforcement is possible.<br>**The Agent SDK on a personal subscription for personal use:** the docs forbid only *offering* it to others, but steer SDK users to API keys.<br>**Third-party orchestrators** that start the unmodified binary under the owner's own login: supported by the "unmodified Claude Code binary" sentence.<br>**ACP adapters** such as `@agentclientprotocol/claude-agent-acp`, which are built on the Agent SDK: greyer |
| Not allowed | Sharing the account or token; serving other users from the subscription; reselling; tools that take the OAuth token out to call the API directly, or that spoof the harness |

### OpenAI (Codex CLI on a ChatGPT plan)

**What the documents say:**

- **[Terms of Use](https://openai.com/policies/row-terms-of-use/)** (effective 1 January 2026) prohibit:
  - "Automatically or programmatically extract data or Output";
  - "circumvent any rate limits";
  - "share your account credentials".
- **[Codex authentication](https://learn.chatgpt.com/docs/auth):**
  - For headless machines, "prefer device code authentication", or copy `~/.codex/auth.json`.
  - "Use API key authentication for programmatic Codex CLI workflows, such as CI/CD jobs."
  - "Don't expose Codex execution in untrusted or public environments."
- **[Non-interactive mode](https://learn.chatgpt.com/docs/non-interactive-mode.md):** `codex exec` "reuses saved CLI authentication by default".
- **[CI/CD with ChatGPT auth](https://learn.chatgpt.com/docs/auth/ci-cd-auth):**
  - "an advanced workflow for enterprise and other trusted private automation";
  - "Do not use this workflow for public or open-source repositories";
  - "Do not share the same file across concurrent jobs or multiple machines";
  - "The right way to authenticate automation is with an API key."
- **`openai/codex-action`**, the GitHub Action, takes an API key or OIDC only. No ChatGPT auth.

**Verdict for Codex:**

| Status | What |
|---|---|
| Allowed but discouraged | `codex exec` or `codex app-server` with a ChatGPT login, on the owner's own trusted, private server: one `auth.json` per machine, never shared across concurrent jobs |
| Grey | The Terms of Use line on extracting Output programmatically. Any public repository: the CI guide says no |
| Not allowed | Sharing the account; getting around the limits |

**Usage windows:**

- **Claude Max:** a rolling 5-hour window plus weekly caps, shared with chat ([support article](https://support.claude.com/en/articles/11014257)).
- **Codex Plus:** a 5-hour window plus weekly limits.
- **Codex Pro:** currently no 5-hour limit; a weekly limit may apply ([pricing](https://learn.chatgpt.com/docs/pricing)).

## 2. Candidates

| Project | Runs subscription CLIs | Triggers | Isolation | Self-host, arm64 | Human in the loop | Playbook format | License | Activity | Missing for the owner |
|---|---|---|---|---|---|---|---|---|---|
| **Cezar** (open-mercato/cezar) | Yes: "Uses your own `claude`, `codex`… login. No API key needed." Claude headless (stream-json); Codex through `codex app-server` | GitHub issue and PR events (polled), labels, cron schedules, Jira and Linear events, CLI and HTTP API | A Git worktree per task only. Codex defaults to `danger-full-access`; no container per task | `npx cezar-run server-install --platform ubuntu-vps`, Node 20; arm64 **(unverified)** | A `gate.human` approve-or-reject node, a review gate, `github.wait-ci`, phone push | YAML workflows (`.ai/cezar/workflows/`) of agent steps and shell checks with retries; Markdown skills; a runner per step | MIT | 2026-12-13, v0.21.0, 1.3k stars; young, mostly one maintainer | Container isolation; a Backlog.md trigger; an inbound alert webhook (it polls, but has an HTTP API) |
| **Multica** (multica-ai/multica) | Yes: a daemon on the owner's machine runs `claude`, `codex` and 30+ CLIs with "the tool logins you already pay for" | Assigning an issue to an agent; Autopilots (cron); webhooks; GitHub, GitLab, Gitea | The daemon runs on the host; isolation per task **(unverified)** | Docker Compose or Helm with Postgres 17; arm64 images in the release workflow and an arm64 install script | Review gates; "nothing ships without a human" | Skills plus squads; its own board | "Multica License": Apache-2.0 with conditions (no hosted service for third parties; self-hosting for own use is free) | 2026-12-13, 60.3k stars | Its own issue board, not Backlog.md; Postgres is heavy on a Pi; built for teams |
| **Agent Orchestrator** (OrchestratorInc/agent-orchestrator, formerly ComposioHQ) | Yes: Claude Code, Codex and 30+ agents through their CLIs | GitHub and GitLab issue intake (behind `AO_TRACKER_INTAKE=on`, read-only toward issues); cron and RRULE automations; CI failures and review comments routed back to the worker | Worktrees; a Docker agent adapter exists | A desktop app plus "Remote hosts" on a Linux VM, x64 or arm64, **experimental**; mobile apps | Approvals and questions on mobile | An orchestrator agent plans the workers; no declarative workflow file found | Apache-2.0 | 2026-12-13, 15.8k stars | The headless server is experimental; intake is partial; remote hosts need an AO account sign-in |
| **OpenHands Agent Canvas** | Yes, through ACP adapters (`claude-agent-acp`, `codex-acp`); docs show a Pro/Max login or `CLAUDE_CODE_OAUTH_TOKEN`, and Codex's `auth.json` | Automations: schedule, GitHub repository monitor, Slack; "webhook events" in the README | Docker sandbox backends, VMs | Docker image `ghcr.io/openhands/agent-canvas`; arm64 **(unverified)** | A conversation UI | Prompt presets or script bundles | MIT | 2026-12-13, 95.5k stars | ACP over an Agent SDK wrapper is the grey path under the terms; automations may not use ACP agents **(unverified)** |
| **OpenAI Symphony** (openai/symphony) | Codex only (`codex app-server`; ChatGPT auth works with app-server) | Polls a tracker: Linear, GitHub, GitLab, Jira, Asana; label and state filters | A workspace folder per issue; sandboxing left to Codex | An Elixir reference implementation, or "build your own" from SPEC.md | A handoff state such as "Human Review" | `WORKFLOW.md` (front matter plus prompt), Codex skills | Apache-2.0 | Last commit **2026-09-15**, 28.4k stars, a "low-key engineering preview" | No Claude; stale; tracker polling only |
| **Paperclip** (paperclipai/paperclip) | Yes: `claude-local` and `codex-local` adapters | Heartbeats, routines (cron, webhook, API), assigned tasks | Sandbox provider plugins | A Node server plus a Dockerfile | Approvals, budgets | Org chart, roles, skills | MIT | 2026-12-13, 121.5k stars | Models a business organisation rather than code work; heavy for this use |
| **claude-code-action** (anthropics) | Yes: `claude_code_oauth_token` | Any GitHub Actions event: issues, `@claude` comments, PRs, `schedule`, push with path filters, `workflow_dispatch`, `repository_dispatch` | The Actions runner (ephemeral or containerised self-hosted runners) | The owner's own runner; arm64 Linux runners **(unverified, believed supported)** | GitHub environments with required reviewers; PR review | The prompt can be `/skill-name` from `.claude/skills`; plugins | MIT | 2026-12-11, 10.3k stars | Codex; orchestration and queueing across runs; awareness of usage windows |
| **Claude Code cloud scheduled tasks** | Yes, the official path | A schedule (at most hourly), an API POST, GitHub PR, issue and release events (capped per hour) | An Anthropic cloud VM; pushes to `claude/*` branches | Not self-hosted on Pro or Max; self-hosted runners are a Team and Enterprise beta only | Runs land as branches and PRs | A prompt, a repository and connectors | Proprietary | Research preview | Not on the owner's hardware; no Codex |
| **Codex cloud and its GitHub integration** | Yes, on the ChatGPT plan | `@codex review`, automatic review; scheduled tasks; event triggers (GitHub PR activity, Slack, Gmail) on the web only | OpenAI's cloud | Not self-hostable | Review | A prompt | Proprietary | — | On GitHub, review only per the docs; no self-hosting |
| **Vibe Kanban** (BloopAI) | Yes, 10+ CLIs | A manual Kanban board | Worktrees | Local, through `npx` | Diff review | None | Apache-2.0 | 2026-12-05, 29.0k stars; **the company shut down on 2026-04-10; community-maintained since** | No event triggers; uncertain future |
| **Claude Squad** | Yes (tmux) | Manual | Worktrees | A local terminal app | Review before push | None | AGPL-3.0 | 2026-11-13, about 9.0k stars | Not a server; no triggers |
| **Sculptor** (Imbue) | Claude Code, Pi, any terminal agent | Manual | Workspaces; Docker or a remote backend, experimental | Desktop, Linux arm64 included | Review | Bundled skills | MIT | 2026-12-12, 290 stars | No triggers; research preview |
| **Conductor** (Melty) | Uses the owner's Claude Code login | Manual | Worktrees | A Mac app; open source **(unverified; appears closed)** | Review | None | — | — | Not a Linux server |
| **Terragon** | It ran Claude Code and Codex in the cloud | — | — | — | — | — | — | Shut down; the repository is an as-is snapshot (secondary source) | Dead |
| **n8n or Windmill shelling out to `claude -p`** | Yes, if it starts the unmodified CLI; community nodes vary, and some wrap the SDK or need API keys | Any n8n trigger (webhooks, cron) | Whatever is built | n8n runs on arm64 **(unverified)** | n8n "wait" nodes | An n8n graph | Fair-code (n8n) | — | All the coding-agent plumbing: worktrees, PRs, retries |

**Also seen, lightly checked** (last commit date and license from Git):

- **Codeman** (MIT, 2026-12-03): tmux, Docker sessions, schedules, and "auto-resume when a subscription limit resets".
- **casm** (MIT, 2026-11-21): schedules, and shows each provider's subscription windows.
- **Paseo** (2026-12-13): a daemon with a Docker web UI.
- **Emdash** (2026-12-13): a desktop app, Linux arm64 included, with issue intake.

## 3. Recommendation

**1. The safest backbone, for the terms and for Git: GitHub Actions with `anthropics/claude-code-action@v1` and `CLAUDE_CODE_OAUTH_TOKEN`, on an ephemeral self-hosted runner on the owner's server.**

- **Triggers:**
  - issues, `@claude` comments and PR events;
  - `schedule`;
  - `push` with `paths: backlog/**`, which is the Backlog.md trigger;
  - `repository_dispatch`, which is how a monitoring alert such as a CPU spike comes in.
- **Playbooks** run as `/skill-name` prompts.
- **Safety:**
  - branch protection keeps `main` safe;
  - GitHub environments with required reviewers give approval steps. **Corrected by [the workflow engines research](workflow-engines-research-2026-12-13.md#3-a-general-engine-with-cli-steps-or-the-tools-built-for-coding-agents):** on the Free, Pro and Team plans, required reviewers work only on public repositories, and a queued self-hosted job is cancelled after 24 hours;
  - the GitHub mobile app is the view.
- **The owner would build:**
  - a containerised, ephemeral runner image with `claude` and `codex`;
  - a small dispatcher;
  - a Codex step through `codex exec` with ChatGPT auth, on a trusted private runner only;
  - concurrency limits tuned to the usage windows;
  - a bridge from the monitoring server to `repository_dispatch`.
- **Caveat:** the agent necessarily holds the model token. Keep every other secret out of the job.

**2. The best "framework" fit, for a ready cockpit: Cezar.**

- **What it already has:**
  - subscription CLIs;
  - multi-step YAML workflows with skills;
  - human gates and CI waits;
  - GitHub-event and cron automations;
  - a mobile web UI;
  - a VPS install.
- **Missing:**
  - container isolation: it uses worktrees only, and agents see the host's credentials;
  - a Backlog.md watcher;
  - an inbound webhook for alerts;
  - verified arm64 support.
- **Risk:** it is young (v0.21), with a small community.

**3. An alternative cockpit: Multica.**

- **For:** self-hosted Docker with arm64 images; issues assigned to CLI agents; cron and webhook autopilots; review gates; a large community.
- **Caveats:** its own board instead of Backlog.md; Postgres is heavy for a Pi; its license has conditions, which are fine for personal use.

**Do not pick:** Symphony (Codex only, stale since September), Vibe Kanban (the company closed) or Terragon (dead).

**The main risks:**

- **The terms may change.** Anthropic tightened third-party use between January and April 2026.
  - Third-party orchestrators that start the unmodified CLI are permitted today.
  - Wrappers built on the Agent SDK or ACP are greyer.
  - Re-check the legal page before relying on any of this.
- **Usage limits.** Limits assume "ordinary, individual usage", with 5-hour and weekly caps, so a 24/7 fleet will hit the weekly cap. Queue the work and respect the resets; do not rotate accounts.
- **Codex with ChatGPT auth in automation is officially discouraged,** and "not for public or open-source repositories". That matters if the repositories are public.
- **The Raspberry Pi 5.**
  - arm64 builds exist for Multica, Agent Orchestrator's remote hosts, and the Sculptor and Emdash desktop apps.
  - Cezar's and OpenHands' arm64 support is unverified.
  - RAM limits how many agents run at once; an x86 server is safer.
- **Maturity.** Most cockpits are under a year old and change weekly.
