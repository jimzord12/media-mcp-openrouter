# Research gaps (12 Dec 2026)

The pages and topics that the two research runs (tools; subscription CLIs) could **not** read or settle. A better web-research service should retry these first. Everything else in the design draft came from pages that were read directly.

## Pages that couldn't be opened

| Site | What we needed from it | What we used instead |
|---|---|---|
| inspect.aisi.org.uk | Inspect AI's exact API: `@modelapi`, `model_graded_qa` (several grader models, voting), `epochs`, grouped metrics, sandboxes | Search snippets and prior knowledge |
| meridianlabs-ai.github.io (inspect_swe) | The Claude Code / Codex agents' docs and changelog | The cloned GitHub source |
| promptfoo.dev | Providers (`exec:`, Python, `anthropic:claude-agent-sdk`, `openai:codex-sdk`), `--repeat`, `llm-rubric` | The cloned docs source on GitHub |
| developers.openai.com | Codex CLI: `codex exec`, `--json`, login for CI/CD (`/codex/auth/ci-cd-auth`) | Snippet only |
| openai.com | The Terms of Use (`/policies/row-terms-of-use/`); the promptfoo acquisition post | Snippet only |
| help.openai.com | Codex usage limits on ChatGPT plans (article 11369540) | Snippet only |
| geminicli.com | Gemini CLI headless mode | Google's blog on the move to Antigravity |
| antigravity.google | `agy` headless docs (`/docs/cli/headless`), the terms and the FAQ | Snippet only |
| infoworld.com, thenewstack.io | News on Antigravity's 1–2 Dec 2026 terms change | Search snippets |
| api.github.com | Release dates and activity of repositories | PyPI and npm |

## Topics with partial or second-hand answers

| Topic | Why it's unsettled | The question to answer |
|---|---|---|
| Anthropic: does `claude -p` on a plan still draw from plan limits? | A move to a separate credit was planned for 15 Jun 2026, then paused. Only third-party reports | What does Anthropic's own help page say today? |
| Anthropic: the Agent SDK on a plan login | The legal page says SDK developers "should use API key authentication" | Is personal, local use of the SDK on one's own plan allowed? |
| OpenAI: scripted use of a ChatGPT plan | Terms forbid programmatic extraction, yet a CI guide exists | Is `codex exec` for personal evals explicitly allowed? |
| Google: Antigravity terms section 6 against the FAQ | They conflict, read only via secondary sources | Is headless `agy` for personal evals allowed? What gets suspended? |
| `agy` headless | A reported hang when output is redirected (issue #318); approval flags unconfirmed; credentials in Docker unproven | Does `agy -p` run reliably in a container on a Google sign-in? |
| Codex on ChatGPT sign-in | Some models retired 31 Aug 2026 (from promptfoo's docs only) | Which models and effort levels does a plan offer today? |
| Usage caps | 5-hour windows and weekly caps, numbers not read from vendor pages | How many short headless prompts fit in a window, per plan? |
| Inspect `model_graded_qa` with several judges | Not confirmed from the docs | Does it take a list of grader models and merge by vote? |
| OpenTelemetry GenAI conventions | Status read from a secondary summary | Still "Development" as of Dec 2026? |

## Retry with Firecrawl, Exa and Tavily (12 Dec 2026, same day)

Every page above opened. What changed:

| Topic | Status | Finding |
|---|---|---|
| Inspect judge panel | Resolved | `model_graded_qa` takes a list of grader models. Each grades on its own, and by default a **strict majority** wins ("more than half of the panel"). A judge with no readable grade withholds its vote, so a run can end unscored. `reducer="mode"` gives plurality |
| `claude -p` on a plan | Resolved | It still draws from the plan's limits. The planned separate credit (June 2026) was paused (Anthropic help center, 7 Oct 2026) |
| Agent SDK on a plan login | Resolved | Personal use on your own plan is supported. A product for others needs an API key |
| Antigravity terms | Resolved, **no conflict now** | Since 1 Dec 2026, the terms and the FAQ both permit headless `agy`, including calls from another harness. Banned: OAuth tokens in third-party software, a raw model proxy, pooled entitlements. The penalty is suspension of Antigravity only. Some users were wrongly suspended on 1 Dec, and Google said it would fix it |
| `codex exec` on a ChatGPT plan | Still partial | Documented for "trusted private automation", with API keys recommended. The docs say **not to use account login in CI for public repositories**. The terms still forbid programmatic extraction |
| `agy` headless | Still partial | The old hang bug is closed, but others are open (print mode not exiting, hangs with stdin open or 3+ CLIs at once). A Google sign-in inside Docker is still not documented |
| Codex models and effort on a plan | Still partial | The plan offers the GPT-6.x family now. Effort levels vary by model and plan and aren't listed |
| Usage caps | Still partial | Codex publishes local messages per 5 hours per model and plan (from a few to thousands; Pro has no 5-hour limit). Anthropic publishes no numbers |
| OpenTelemetry GenAI | Resolved | Still "Development" |
| Others | — | OpenAI has owned promptfoo since March 2026. OpenAI Evals shut down on 30 Nov 2026 |

**Which tool for what (lesson):**
- **Firecrawl:** best for official docs and terms pages, which are often JavaScript-heavy. Its live fetch (`maxAge: 0`) is essential for pages that change. Best for GitHub issues too (developer search).
- **Exa:** most reliable for clean full-text docs and for news.
- **Tavily:** fastest for targeted searches within one domain. But its extract served **stale copies of terms pages**: never trust it for legal text without a live check.
