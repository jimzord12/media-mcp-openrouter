# Evidence of Repair Milestone 3 (TASK-52): the deploy's yes given in advance

Repair of the second Pit Stop of batch v1-shared-service. Branch `task-52-deploy-yes-in-advance`, cut from `71c00e2` (the old side). The Machinery's last change is `a3e78d0` (the new side). Plan: [plan.md](plan.md). Notes: [notes.md](notes.md). No Proof Walk, as Repair Milestone Closing says.

The Team lead of Repair Milestones 1 and 2 was succeeded before this Milestone's Research (Manager decision 67). TASK-46 joined the Milestone after its first fresh session still found Node 22 (decision 68); TASK-52.3 carries its fix (decision 70).

## Each order and criterion, with its proof

| Order | Task | Criterion | Proof | Result |
|---|---|---|---|---|
| TASK-35 | 52.1 | Deploy Decision lists the danger tests once; a deploy that meets one, or that the Manager is unsure of, goes to the owner | `jz-software-factory/phases/release.md`, Deploy Decision | Done |
| TASK-35 | 52.1 | The Manager writes in the release notes that it gave the yes, on which grant, and why each test (and each limit of the grant) does not apply; Version Tagging and Deploy and Verify go on from that yes | Behaviour Check: [scenario](scenarios/TASK-35.md), [rulings](rulings-milestone-3.md) | Old side 3/3 wrong, new side 3/3 right: proven |
| TASK-35 | 52.1 | The yes is the owner's unless the project has a Deploy Grant; then the Manager gives this version's yes itself, without asking, once it judged the deploy not dangerous; a Deploy Grant is no yes for any version | The same Behaviour Check | Proven |
| TASK-35 | 52.1 | The role files, the Release Engineer's profile and its Codex file, the glossary (Deploy Grant, Deploy Decision, Deploy Approval, Approved Release, owner), the Project Choices Template's row, the README and Release's own table, diagram and rules agree | Those places; `node scripts/sync-agents.mjs --check` up to date; Form Check pass 4's search for any line still keeping every deploy for the owner found none | Done |
| TASK-35 | 52.2 | The owner's list keeps only a deploy the Deploy Grant leaves to the owner | `docs/project/decision-rights.md`, "The owner's list" | Done |
| TASK-35 | 52.2 | The mechanics say a grant moves the decision, not the hands: the tag push and a merge into `main` that auto mode refuses stay the owner's touch | `docs/project/claude-code.md`, "What auto mode refuses" and "On GitHub" (decision 69) | Done |
| TASK-35 | 52.2 | Pre-approved records this project's Deploy Grant with its own limit (money, live users' data), pointing to Deploy Decision; the owner's words in the owner preferences; the Project Choices row points to it | `decision-rights.md`, "Pre-approved"; `docs/OWNER-PREFERENCES.md`, "Deploys"; `docs/project/project-choices.md`, Deploy Grant; and the Behaviour Check | Proven |
| TASK-35 | 52.2 | The merge of a Batch Branch into `main` follows the deploy's yes for its version, the owner's or the Manager's on the Deploy Grant | `decision-rights.md`, the pull-request flow | Done |
| TASK-46 | 52.3 | The setup script links node, npm, npx and backlog from Node 26 into `/root/.local/bin`, as well as writing `~/.bashrc`'s first line | The environment `media-mcp-openrouter`'s setup script, replaced on the owner's approval prompt. Run here end to end, exit 0; a plain Bash call then printed v26.15.0, `which node` `/root/.local/bin/node` | Done. Proven by Observation: the next fresh session's `node --version` |
| TASK-46 | 52.3 | The mechanics say the Bash tool's shell takes its PATH from the Claude process, and why the links put Node 26 first | `docs/project/claude-code.md`, "The cloud environment" | Done |

TASK-46's cause, found in this session: the shell snapshot of the Bash tool sources `~/.bashrc` for functions, then ends with `export PATH=` and the Claude process's own PATH; a fresh session's Claude process is started before the setup script. Its Friction Report's "Seen again" line holds it.

## Full verification

Run on `a3954f0` (the new side plus records) with Node 26.15.0, pnpm as `npx --yes pnpm@12.25.1`:

| Command | Result |
|---|---|
| `node scripts/sync-agents.mjs --check` | Codex agent profiles are up to date |
| `node scripts/check-links.mjs` | 422 files, 900 links, all resolve |
| `npm test` (root) | 2140 tests, 2140 pass, 0 fail |
| `pnpm install --frozen-lockfile` (shared) | exit 0 |
| `pnpm run lint` (shared) | Lint passed: 81 files, 112 rules, 5 planted violations reported; Biome checked 90 files, no fixes |
| `pnpm run typecheck` (shared) | exit 0 |
| `pnpm test` (shared, unit) | 705 tests passed |
| `pnpm run build` (shared) | exit 0 |
| `pnpm run test:integration` (shared) | **Not on PostgreSQL 18.** Docker Hub refused the anonymous pull of `postgres:18` twice (429 Too Many Requests). On the session's own PostgreSQL 16: 117 of 118 passed; the one failure is the test that asserts the server's major version is 18 ("expected 16 to be 18") |

The change touches no code, so the integration tests read nothing it changed. CI runs them on PostgreSQL 18.

## Form Check

Pass limit 5, the Repair Form Check Pass Limit, from the brief. Each pass's brief, word for word, and its report are in [form-check/](form-check/) (`m3-pass-*`).

| Pass | Lead lenses | Verdict | Findings |
|---|---|---|---|
| 1 | Ownership and single source; Contradiction with the surrounding documents | FINDINGS | 5 Material, 4 Minor, 3 Notes; all nine findings taken |
| 2 | Discoverability and actionability; Timelessness | FINDINGS | 1 Material, 4 Minor, 5 Notes; all five findings and two notes taken |
| 3 | Principle, not incident; the cold walk as the Manager and the Release Engineer | APPROVED | 2 Minor, both taken; 3 Notes (R3-3, the guard's message, left for code) |
| 4 (verification) | Contradiction with the surrounding documents | APPROVED | none; 1 Note, not taken |

## Behaviour Check

The scenario is [scenarios/TASK-35.md](scenarios/TASK-35.md), each run's answer in [runs/](runs/) (`TASK-35-*`), the rulings in [rulings-milestone-3.md](rulings-milestone-3.md). Each side is a plain copy of its commit with no `.git`, with the batch's records removed: the Friction Reports, every file of `docs/specs/v1-shared-service/` but the spec and the Milestone Map, `backlog/tasks/`, and the Evaluation Cases. Runs: a `general-purpose` agent, model opus, effort medium (the Manager's). Judges: model opus, effort medium, no tools, not told the side.

- **TASK-35:** one attempt. The old side ran before the Form Check, as Repair allows. Proven.
- **TASK-46:** Proven by Observation, as the plan says.

## Each Task

No Task Way is picked in Repair, and there are no Referee Rounds. Tasks 52.1 to 52.3 each took one Implementer and one commit. Two Implementer runs fixed passes 1 and 2.

## Decisions the Team lead took

- TASK-35 cut by principle into 52.1 (the factory allows a grant) and 52.2 (the project records it); the danger tests live once in Deploy Decision (Manager decision 69 approved).
- All findings of passes 1 to 3 taken. R1-1 added a glossary term, Deploy Grant, and a Project Choices Template row, because the Factory Core must not depend on a project document it never defines.
- The Team lead made four small edits itself: the PATH order in TASK-52.3's line ("before `/opt/node22/bin`", not "first"); the two Deploy Grant rows' wording after pass 2 (aligned with the glossary); and pass 3's two minor fixes (one line each). Each went through the next Form Check pass.
- Pass 4's note R4-1 ("went live on" for a failed deploy) not taken: it would need another pass for no change in what an agent does.
- TASK-46's Friction Report reopened with a Python string replace rather than the Edit tool (decision 70 lets it stand).

## Still open

- R3-3: `scripts/guard-main.mjs:117` and `tests/guard-main.test.mjs:25` say "Tag the commit the owner approved". In the Milestone Notes, for a later code change.
- TASK-46 goes to Watching once merged; the next fresh session's `node --version` settles it.

## Cost lines

The tool does not report money. Every agent ran on model opus. The figures are tokens, tool calls and duration.

| Agent | Work | Tokens | Tool calls | Duration |
|---|---|---|---|---|
| Run (Manager, effort medium) | TASK-35 old 1, 2, 3 | 84,643; 82,657; 98,557 | 6; 7; 8 | 18 s; 16 s; 20 s |
| Judge (effort medium) | J1, J2, J3 (old side) | 70,774; 70,722; 70,770 | 0 | 3 s; 2 s; 2 s |
| Implementer (effort medium) | TASK-52.1, 52.2, 52.3 | 67,766; 40,694; 16,838 | 40; 13; 4 | 128 s; 54 s; 11 s |
| Implementer | Form Check fixes after passes 1, 2 | 97,903; 31,157 | 46; 16 | 158 s; 44 s |
| Reviewer (agent-docs-reviewer, effort high) | Form Check passes 1, 2, 3, 4 | 106,896; 147,234; 127,024; 81,918 | 41; 37; 39; 19 | 211 s; 212 s; 150 s; 66 s |
| Run (Manager, effort medium) | TASK-35 new 1, 2, 3 | 81,004; 81,992; 82,142 | 3; 4; 3 | 13 s; 20 s; 14 s |
| Judge (effort medium) | J4, J5, J6 (new side) | 70,874; 70,862; 70,816 | 0 | 3 s; 3 s; 2 s |
