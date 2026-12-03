# Media MCP: Claude Code instructions

@AGENTS.md

The rules above apply to every agent. The rest of this file is how Claude Code works in this repository.

## Shell

Node is managed by fnm and is not on PATH in tool shells unless the machine's user PATH includes fnm's default alias folder. If `node` is not found, start each PowerShell command that needs `node`, `npm`, `npx`, `pnpm` scripts, or `backlog` with:

```powershell
fnm env --shell powershell | Out-String | Invoke-Expression
```

Use the PowerShell tool for commands. The Bash tool fails on this machine's fnm profile hook.

## Skills

Claude Code reads skills from `.claude/skills/`, a copy of `.agents/skills/` (see [the conventions](docs/CONVENTIONS.md#agent-docs-skills-and-profiles)). If the installed skills are missing (for example `.agents/skills/using-agent-skills/`), restore them as [the conventions](docs/CONVENTIONS.md#skills) say. Then, in a session started in this checkout (not a task worktree, which needs only the restore), when `.claude/skills/` is missing or `.agents/skills/` was restored or changed, refresh the copy:

```powershell
New-Item -ItemType Directory -Force .claude/skills | Out-Null
Copy-Item .agents/skills/* .claude/skills -Recurse -Force
```

Read the skill for the phase before starting it, and follow its steps:

| Phase | Skill |
|---|---|
| Starting a task, or unsure which skill applies | `using-agent-skills` |
| Using a library or API | `source-driven-development`: check the installed version's types and docs first |
| Writing code | `incremental-implementation` with `test-driven-development`: write the failing test, then the code |
| After implementing | `code-review-and-quality`, through the reviewer loop below |
| Release work | `shipping-and-launch` |

## Company protocol

The main session is the manager. Read [the Company protocol](docs/COMPANY-PROTOCOL.md) at the start of a session and work by it. In short:

- The manager plans, assigns, decides on the owner's behalf, examines each pull request and its evidence as a skeptic, squash-merges it, and reports to the owner at milestones.
- A `team-lead` agent owns one Backlog task from plan to a merged pull request and directs the engineers: `implementer`, `tester`, `polisher`, and `task-reviewer`. The profiles are in `.claude/agents/`.
- Every change reaches `main` through a pull request from a task branch. The team lead opens it, the manager merges it and deletes the branch, and the team lead then cleans up its local branch and worktree.
- Every report up the chain has a mandatory evidence section. Effort follows the rigor level in the protocol: balanced, for a hobby service with a few trusted users.
- A question goes one level up and only as far as it needs to: engineer, team lead, manager, owner. An engineer returns one report and ends. A team lead lives for the whole task and converses with the manager through `SendMessage`, so continue the same team lead instead of starting a new one.
- The owner decides spending, outside writes other than the pull-request flow, secrets and accounts, destructive actions, V1 scope, and changes to these instruction files. The manager decides the rest and records each decision with its reason in the task notes.
- Every final report ends with a "Problems and improvements" section. Proposals worth keeping become files in `docs/improvements/`, and nothing in one is an instruction until the manager or the owner accepts it.
- A manager is replaced only by another manager, through the handover in the protocol: stop the team leads at a resumable point, write the handover, start the new manager, check its understanding, give the green light, and wait for the owner's approval.
- Very small work the manager does directly. Simple but wide work goes to one engineer, followed by the reviewer loop. A real task gets a team lead.

## Workflow for every Backlog task

1. `backlog task view TASK-N --plain`, mark it In Progress, and record the plan with `--plan`.
2. State assumptions and any decision the spec does not settle. A choice that adds a dependency or a tool the spec does not name is the manager's decision, recorded in the task. A change to the approved V1 scope needs the owner's answer before it is built.
3. Build in thin slices, test first. Keep lint, typecheck, unit, and integration checks green as you go.
4. Run the full verification and record the results with `--append-notes`.
5. Run the reviewer loop.
6. Check each acceptance criterion only when a test or command proves it. If a criterion cannot be proven inside this task, leave it unchecked and tell the owner.
7. Write the final summary and mark the task Done only after the reviewer approves.

## Reviewer loop

No task is Done until an independent reviewer approves it. Whoever spawned the implementer runs this loop: the team lead for its task, the manager for work it handed to a single engineer.

1. Spawn a fresh `task-reviewer` agent (defined in `.claude/agents/task-reviewer.md`). Give it the task ID, the files in scope, the `TEST_DATABASE_URL` of a running disposable PostgreSQL 18, the round number, and the earlier rounds' findings. A pointer to far-away code the change touches is fine. Do not tell it what anyone thinks of the code, what is already checked, or what to look at first.
2. Fix every Critical and Required finding, with a test that would have caught it. Take Optional findings that are cheap and clearly right. If you believe a finding is wrong, check it by experiment, then either fix it or record the evidence that rules it out.
3. Rerun the verification, then spawn a new reviewer for the next round. Never reuse a reviewer: it must read the code fresh.
4. Stop when a round returns `APPROVE` with nothing above Optional. Record each round's verdict and finding counts in the task notes.
5. If three rounds pass without approval, a team lead takes the open findings to the manager. The manager decides how to proceed, and brings them to the owner when they are a real risk.

## Editing

- Change files with the Edit and Write tools. Never rewrite source with shell find-and-replace.
- After changing a linter, formatter, or compiler configuration, including through a tool's own `migrate` command, read the resulting file and confirm the check still fails on a known violation.
- Commit on a task branch as the work proceeds. Never commit or push to `main` directly: changes reach it through a pull request.
