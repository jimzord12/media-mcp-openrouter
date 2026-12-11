# Form Check of Repair Milestone 1, pass 1: the report and its dispositions

Reviewer: a fresh `agent-docs-reviewer`. Verdict: FINDINGS. 0 Blocking, 1 Material, 5 Minor, 4 Notes. Each fix that would add a rule was weighed against the order first.

| Finding | Severity | In short | Disposition |
|---|---|---|---|
| R1-1 | Material | `claude-code.md:79`: the rule fires only for a host not listed; the report's second case, a host reached only through a route the brief keeps out, has no way on | Taken: the condition covers both |
| R1-2 | Minor | `:81` against `:79`: a Team lead whose session lists the connector could read the page itself or pass the question up | Taken: each level that lists the connector reads and answers; one that does not passes it up |
| R1-3 | Minor | `:81`: the agent that asked is not told to record the URL and the quote | Taken: one clause |
| R1-4 | Minor | `:81`: "a sub-agent started with the Agent tool" is too broad, since a profile with no `tools:` line gets every tool | Taken: "an agent whose profile's `tools:` line names no MCP tool" |
| R1-5 | Minor | `:81`: the rule that holds for every agent sits last, in the paragraph on agents without the connector | Taken: it leads the rule, in `:79` |
| R1-6 | Minor | `:47`: the record assumes the session that started the database reports the tests | Taken: the session that started it records where the tests' result is reported |
| R1-7 | Note | The `web-fetch` step stands in both places | Left: the Task's third criterion asks that the two places agree, and they do |
| R1-8 | Note | No step for a Manager whose own session lacks the connector | Left: a new rule beyond the order |
| R1-9 | Note | Engineers, the Reviewer and the Scout cannot start a `web-fetch` agent; covered only by implication | Left: the second paragraph covers them |
| R1-10 | Note | "a mirror of unknown origin" near the named image mirror | Taken: "a mirror of the page" |

The Implementer checked each fix against `docs/CONVENTIONS.md` ("A test database for a brief", "Agent profiles"), `.claude/agents/team-lead.md`, `jz-software-factory/roles/engineer.md` and the Steps table's rows on sending a question up, and found one thing: the profiles bar calls to "any other paid or external service", which a reader may take to bar the connector. That went to the Manager as a question before pass 2. The Manager settled it: the connector read is allowed to the Manager and a Team lead only, is not a call the profiles' line bars, and is one page per fact needed with no crawl or map; every other agent asks the role that started it. A second fix wrote that into the two paragraphs on the network, and replaced R1-2's and R1-4's text.

Not checked by the Reviewer, which has no shell and no session tools: the connector's tool name and that it sends no key, and the mirror's pull. The Team lead did both in this session: `supadata_scrape` read a page of `docs.github.com` that the proxy refused with HTTP 403, and `docker pull mirror.gcr.io/library/postgres:18` worked after Docker Hub answered 429.
