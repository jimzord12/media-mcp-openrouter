# Plan usage for agents: tools and a skill

Status: research draft, 2026-12-08. Nothing here is a rule. Researched against Claude Code 2.1.339 and the docs at code.claude.com on that date.

The question: how can an agent see the Claude Max plan's usage (5-hour session, weekly all-models, weekly per-model such as Fable, percent used, reset times) and plan its work by it, in a cloud session, in Claude Code on Windows, and in the desktop app?

## Recommendation

**Adopt no third-party tool. Write a small skill around Claude Code's own `/usage` report.** It is the only source that is first-party, documented, carries the per-model (Fable) weekly row, and needs no token handling.

- **Local (Windows terminal and the desktop app's Code tab):** the agent runs
  `claude -p "/usage" --output-format stream-json --verbose`
  and reads `usage_report.rate_limits.limits[]` from the assistant message. `/usage` is a local command: it makes no model call (the message's model is `<synthetic>`, 0 tokens). Each row has `kind` (`session`, `weekly_all`, `weekly_scoped`), `percent`, `resets_at` (ISO 8601), `severity`, and for `weekly_scoped` a `scope.model.display_name` such as `Fable`.
- **Cloud sessions:** no tool can give a percentage there, first- or third-party (see below). The agent calls the Claude Code Remote `get_session` tool and reads `external_metadata.rate_limit_info`. That gives a coarse signal: `allowed`, `allowed_warning`, or `rejected`, which window, and when it resets. The skill maps `allowed_warning` to "be careful" and `rejected` to "stop".
- **Fallback if `usage_report` proves empty on the owner's machine:** `claude-swap` (`cswap list --json`) is the best third-party CLI: Windows, Linux and macOS, per-model rows, JSON, active, MIT. It reads the Claude OAuth token from the credentials file and calls an undocumented endpoint, so it is a fallback, not the first choice.

One check is still open, and only the owner's machine can run it: whether `usage_report` is populated there. I could not test it in the cloud, because a cloud container has no claude.ai credential (see [Cloud](#cloud-sessions-what-a-session-can-see-about-itself)). The docs say it is populated for a claude.ai login with a known plan type that is not on usage-based billing, which is the owner's case.

## Comparison

"Real" means the plan's limit as Anthropic's servers report it. "Estimate" means a guess from local token logs.

| Candidate | Data | 5h | Weekly all | Per-model (Fable) | Cloud | Windows | How it gets data | Health (2026-12-08) | Skill |
|---|---|---|---|---|---|---|---|---|---|
| **`/usage` → `usage_report`** (first-party) | Real | Yes | Yes | **Yes** (`weekly_scoped`) | No (no claude.ai login) | Yes | Claude Code's own login; no token handling by us | Documented, marked experimental | Write one (small) |
| **Status line `rate_limits`** (first-party) | Real | Yes | Yes | **No** (requested in anthropics/claude-code#112109, open) | No status line in cloud | Yes | Piped by Claude Code to a script you configure | Documented; bugs #109369, #102689 (windows missing for some accounts) | Write one; needs a script that saves the JSON to a file |
| **`get_session` → `rate_limit_info`** (first-party, cloud) | Real, coarse | Only as "warning/rejected" | Same | Possibly, as `rateLimitType` | **Yes** | n/a | Claude Code Remote tool | Not documented as a contract | Write one (few lines) |
| [realiti4/claude-swap](https://github.com/realiti4/claude-swap) | Real | Yes | Yes | Yes | No | Yes | Reads `~/.claude/.credentials.json`, calls undocumented `api.anthropic.com/api/oauth/usage` | ★5.2k, MIT, 35 commits in 30 days | None for reading usage; `cswap list --json` is easy to wrap |
| [steipete/CodexBar](https://github.com/steipete/CodexBar) | Real | Yes | Yes | Yes | No | **No** (macOS app; CLI for macOS/Linux) | OAuth token + undocumented `oauth/usage`, or claude.ai web cookies | ★23.6k, MIT, very active | **Yes**: a read-only `codexbar` skill (JSON) |
| [aqua5230/usage](https://github.com/aqua5230/usage) | Real (copied from the status line) | Yes | Yes | No | No | Yes (tray app; `usage-cli` on PyPI) | Installs a status line hook that saves Claude Code's own `rate_limits`; no token read | ★390, **AGPL-3.0**, very active | **Yes**: `/quota` skill on `usage status --json`; also a "quota-aware mode" that tells Claude at 80/90/95% |
| [leeguooooo/claude-code-usage-bar](https://github.com/leeguooooo/claude-code-usage-bar) | Real | Yes | Yes | Yes | No | Yes (PowerShell installer) | Status line data; per-model rows via the OAuth token and `oauth/usage` | ★397, MIT, active | Yes, but it configures the bar; it does not plan work. `cs --json-output` |
| [uwuclxdy/clauth](https://github.com/uwuclxdy/clauth) | Real | Yes | Yes | Yes | No | Git Bash/MSYS2 only | OAuth token + `oauth/usage`, plus rate-limit headers | ★361, MIT, very active | MCP plugin, aimed at account switching |
| [Astro-Han/claude-pace](https://github.com/Astro-Han/claude-pace) | Real | Yes | Yes | No | No | Bash + jq only | Status line data only | ★248, MIT, quiet since 2026-11-10 | No (a status line) |
| [ccusage/ccusage](https://github.com/ccusage/ccusage) | **Estimate** | Estimated blocks | No real limit | No | Only its own logs | Yes | Local JSONL logs | ★19.8k, MIT | No; wrong data for this job |
| [Maciek-roboblog/Claude-Code-Usage-Monitor](https://github.com/Maciek-roboblog/Claude-Code-Usage-Monitor) | **Estimate** | Predicted | No | No | No | Yes | Local logs, plan limits guessed | ★8.8k, MIT, last push 2026-07-05 | No; wrong data, and stale |

Desktop app: there is no status line there (anthropics/claude-code#41456, open). Its Code tab runs the same Claude Code, so the `/usage` route works the same way as in a terminal.

## Where each source comes from

### `/usage` and `usage_report`

The Agent SDK docs ([TypeScript reference](https://code.claude.com/docs/en/agent-sdk/typescript)) define `SDKUsageReport`. When `/usage` is sent as a prompt, the assistant message carries `usage_report`:

```ts
rate_limits: {
  limits: {
    kind: string;            // "session" | "weekly_all" | "weekly_scoped" (classify on this, never on a label)
    group: string;
    percent: number;         // 0-100
    resets_at: string | null;  // ISO 8601
    scope?: { model?: { display_name: string } | null; surface?: {...} | null } | null;
    severity: string;        // e.g. "normal", "warning", "critical"
    is_active: boolean;      // the row the server picks for a single indicator
  }[] | null;
  extra_usage?: { is_enabled; monthly_limit; used_credits; utilization; currency? } | null;
} | null;
```

Conditions, per the docs: a claude.ai login with a known plan type or the `user:profile` scope, not on usage-based billing. A `claude setup-token` token (`user:inference` only) does not qualify. The type is marked experimental. The docs do not say outright that `claude -p` emits it; the CLI does emit the `/usage` assistant message in `stream-json` (tested), and the CLI binary contains `usage_report`. If Claude Code cannot refetch the limits, `/usage` says "rate limited until <time>", which means the fetch is throttled, not the plan ([costs page](https://code.claude.com/docs/en/costs)).

### Status line `rate_limits`

The [status line docs](https://code.claude.com/docs/en/statusline): `rate_limits.five_hour` and `rate_limits.seven_day`, each `{ used_percentage: 0-100, resets_at: <epoch seconds> }`, for Pro, Max and Ultra, after the first API response. A window can be missing, and is dropped once its reset passes. No per-model window. It only exists while an interactive session runs, and the script only sees it if it saves it somewhere.

### Rate-limit headers

Every API response carries `anthropic-ratelimit-unified-*` headers (5h and 7d utilization and reset, status). A model's own weekly window shows only on that model's responses, so seeing Fable's requires a Fable request (claude-swap's opt-in "Fable probe" spends one tiny request per poll for this). Not documented for subscribers; not useful to us directly, since Claude Code already reads them.

### Cloud sessions: what a session can see about itself

- The container holds no claude.ai credential: no `~/.claude/.credentials.json`, the provider is managed by the host. So `/usage` there returns only the session's cost text with no `usage_report` (tested), and every third-party tool above has nothing to read.
- `get_session` returns `external_metadata.rate_limit_info`, for example `{"status": "allowed_warning", "rateLimitType": "seven_day", "resetsAt": <epoch seconds>, "isUsingOverage": false}`. It is the last rate-limit event that session received. A fresh session has none until its first event; the Manager session had one, this research session did not.
- Meaning, from the SDK's `SDKRateLimitEvent`: `status` is `allowed`, `allowed_warning` ("a warning about a plan usage limit") or `rejected`. `rateLimitType` is not in the public docs; the CLI's own values are `five_hour`, `seven_day`, `seven_day_opus`, `seven_day_sonnet`, `seven_day_overage_included` (the per-model bucket, which is how Fable shows) and `overage` (from anthropics/claude-code#92080, read from the binary). The SDK type also has an optional `utilization`, but the session record did not carry it.
- Enough? Only for the "wrap up" rule. It says "near a limit" and "at a limit", not 85% vs 95%, and the threshold behind `allowed_warning` is not documented.
- A cloud agent can read its own session (`get_session` with no id) or, as a child, its parent's.

## Risks

- **Experimental shape.** `SDKUsageReport` is marked experimental, and `severity`/`is_active` changed from optional to required in SDK v0.3.277. The skill must classify on `kind`, tolerate missing rows, and fall back to "unknown, act carefully".
- **Missing windows.** Open bugs report the 5-hour or weekly window missing for some accounts (#109369, #102689). "Missing" must never read as "0%".
- **Token exposure (third-party).** claude-swap, CodexBar, clauth and usage-bar read the Claude OAuth token from the credentials file (or macOS Keychain). A buggy or compromised version holds a token that can spend the plan. claude-swap also writes credentials when switching accounts; we would use only `list`.
- **Undocumented endpoint.** `api.anthropic.com/api/oauth/usage` is not a public API. It can change shape (it already moved from flat `seven_day_opus` fields to a `limits[]` list) and it throttles callers (HTTP 429). Calling it from a script with a scraped token is outside what Anthropic documents; whether it is allowed under the consumer terms is unclear, so the first-party route is preferred.
- **Licence.** aqua5230/usage is AGPL-3.0. Using it as a tool is fine; copying its code into this repository is not.
- **Estimates mislead.** ccusage-style numbers are not the plan's limit and should not drive the thresholds.
- **Cost of polling.** `/usage` starts a Claude Code process (a few seconds). Run it at task boundaries, not in a loop.

## Install

**Cloud:** nothing to install. The skill calls `get_session` (the Claude Code Remote tool every cloud session has).

**Windows (owner's machine), first-party route:** nothing to install. One-time check, by the owner in PowerShell (no secrets printed):

```powershell
claude -p "/usage" --output-format stream-json --verbose |
  ForEach-Object { $_ | ConvertFrom-Json } |
  Where-Object { $_.type -eq 'assistant' } |
  ForEach-Object { $_.usage_report.rate_limits.limits | Format-Table kind, percent, resets_at, @{n='model';e={$_.scope.model.display_name}} }
```

If `usage_report` sits under `message` instead of the top level, adjust the path; the test in the cloud showed the field absent, not where it lands.

**Windows fallback, only if the check shows no rows:** `uv tool install claude-swap` (or `pipx install claude-swap`), then `cswap list --json`. It reads the existing Claude Code login; do not run `cswap switch` or `cswap auto`.

## Skill sketch

A skill `plan-usage` in `.agents/skills/plan-usage/SKILL.md`, with one helper script per platform (PowerShell and Bash, about 30 lines each) that prints one normalized JSON line:

```json
{"source":"usage_report","session":{"pct":41,"resets_at":"..."},"weekly_all":{"pct":66,"resets_at":"..."},"weekly_models":[{"model":"Fable","pct":88,"resets_at":"..."}],"warning":null}
```

What the agent runs:

1. In a cloud session (`CLAUDE_CODE_REMOTE` is set): call `get_session` and read `rate_limit_info`.
2. Otherwise: run the helper, which runs `claude -p "/usage" --output-format stream-json --verbose` and picks rows by `kind`.
3. When: at the start of a task, before spawning sub-agents, and before each new Milestone or Task. Not more often than every 10 minutes.

Rules (`max` = the highest percent among `session` and `weekly_all`; `model` = the `weekly_scoped` row for the model the session is on):

| Reading | Action |
|---|---|
| `max` < 85, or cloud `status` = `allowed` / no event | Normal. Parallel sub-agents allowed. |
| 85 ≤ `max` < 95, or cloud `allowed_warning` | Fewer parallel sub-agents; work one step at a time. |
| `max` ≥ 95, or cloud `rejected` | Wrap up: commit and push, write the handoff, report the reset time, stop. |
| Fable row ≥ 95 or Fable `rejected` (cloud `rateLimitType` = `seven_day_overage_included` while on Fable) | Switch to Opus for new work (`/model opus`, or `model: opus` when spawning), tell the owner. Then apply the rows above to the remaining windows. |
| No reading, or a window missing | Treat as unknown: work sequentially, and say the reading is unavailable. Never assume 0%. |

Decided by the owner (2026-12-08): a cloud `allowed_warning` means the 85% step (slow down, keep working); only `rejected` means wrap up.

What still needs the owner: the one-time Windows check above.
