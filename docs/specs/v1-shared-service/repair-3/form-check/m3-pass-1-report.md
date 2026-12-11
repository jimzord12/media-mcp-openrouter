# Form Check of Repair Milestone 3, pass 1: the report and its dispositions

Reviewer: a fresh `agent-docs-reviewer`. Verdict: FINDINGS. 0 Blocking, 3 Material, 1 Minor, 2 Notes. Each fix that would add a rule was weighed against the order first.

| Finding | Severity | In short | Disposition |
|---|---|---|---|
| R1-1 | Material | "a script that changes text" now also bans tools that standing rules tell agents to run (`pnpm run format`, `node scripts/sync-agents.mjs`, a `migrate` command, the `backlog` CLI), so "the one exception" is not the only one | Taken: "a script you write to change text", in `CLAUDE.md` and the seven profile lines. It narrows the text; it adds no rule |
| R1-2 | Material | "Before committing" never comes for the Polisher, the Implementer or the Edge-case Tester, which do not commit | Taken: "Before you commit or report the move" |
| R1-3 | Material | The steps are Bash-only; on the owner's Windows machine, PowerShell's `diff` is `Compare-Object`, which is not byte for byte and can give a false pass | Taken in part: the comparison becomes `git diff --no-index --exit-code`, which is byte for byte in both shells, so no wrong copy passes in either. Left open: PowerShell copy commands. They would be a new, untried mechanism in this session, and a copy that goes wrong in PowerShell is still caught by the comparison |
| R1-4 | Minor | "keep what stays in the source file the same way" can be read as "leave it", which leaves a duplicate; "source" means two things | Taken: "write what stays in the original file by the same kind of copy, never by re-typing" |
| R1-5 | Note | `.claude/agents/team-lead.md` has no editing line, so a Codex Team lead sees neither the ban nor the exception | Left: older than this change and beyond the order |
| R1-6 | Note | `git show HEAD:<file>` fails for a file new since `HEAD`; only the moved ranges are compared | Left: edge cases, and the tests cover the rest |

Each fix is checked against the other files the rule touches: the seven profiles and their Codex copies.
