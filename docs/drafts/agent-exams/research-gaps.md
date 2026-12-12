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
