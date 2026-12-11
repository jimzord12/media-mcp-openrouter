# Evidence of Repair Milestone 1 (TASK-84): what a cloud session does when its network refuses

Repair of Pit Stop 4, the Pit Stop after Milestone 1 (TASK-65) of batch v1-video-submissions. Branch `task-84-cloud-session-network-refusals`, cut from `a4d26c1`. The Machinery's last change is `a964429`; the full verification ran on `6861f65`, which adds only Form Check records to it. Plan: [plan.md](plan.md). Notes: [notes.md](notes.md). No Proof Walk, as Repair Milestone Closing says.

## Each order and criterion, with its proof

| Order | Task | Criterion | Proof | Result |
|---|---|---|---|---|
| TASK-68 | 84.1 | When Docker Hub refuses the pull of `postgres:18`, the session pulls `mirror.gcr.io/library/postgres:18`, the same official image, and starts the database from it, without asking the Manager | `docs/project/claude-code.md`, "In a cloud session", the paragraph on the Docker daemon | Done. Proven by Observation (plan), and observed once here: see "Observed" |
| TASK-68 | 84.1 | The session that started the database records the image reference with its digest and the server's `SELECT version()` where the tests' result is reported | The same paragraph | Done, by reading. This evidence holds such a record, below |
| TASK-68 | 84.1 | The integration tests go to the Manager only when the mirror refuses too | The same paragraph | Done, by reading |
| TASK-73 | 84.2 | A documentation page the session cannot read is read through a `web-fetch` agent first, then through the web-scraping connector by the Manager or a Team lead whose session lists it, with the URL and the quote recorded, and never around the network | `claude-code.md`, "The cloud environment", the first paragraph on the network | Done. Proven by Observation (plan), and observed once here: see "Observed" |
| TASK-73 | 84.2 | Every other agent asks the role that started it, naming the page and what it needs; a Team lead reads the page or asks the Manager | "The cloud environment", the second paragraph on the network | Done, by reading |
| TASK-73 | 84.2 | "What auto mode refuses" and "The cloud environment" agree: the `web-fetch` agent first, then the connector, then the Manager | Both places | Done, by reading |

TASK-84.2's criteria are as the Manager set them in Task Examination and after Form Check pass 1: the connector read is the Manager's and a Team lead's only.

## Full verification

Run on `6861f65` with Node 26.15.0 and the installed pnpm 12.25.1:

| Command | Result |
|---|---|
| `node scripts/sync-agents.mjs --check` | Codex agent profiles are up to date |
| `node scripts/check-links.mjs` | 743 files, 1742 links, all resolve |
| `npm test` (root) | 2260 tests, 2260 pass, 0 fail |
| `pnpm install --frozen-lockfile` (shared) | exit 0 |
| `pnpm run format` (shared) | Checked 115 files, no fixes applied |
| `pnpm run lint` (shared) | Lint passed: 106 files, 112 rules, 5 planted violations reported |
| `pnpm run typecheck` (shared) | exit 0 |
| `pnpm test` (shared, unit) | 981 tests passed |
| `pnpm run build` (shared) | exit 0 |
| `pnpm run test:integration` (shared), with `dockerd` started by hand and the database started by the README's command with the mirror's image | 18 files, 231 tests passed |

The database's record, as TASK-68's new text asks: image `mirror.gcr.io/library/postgres:18`, digest `sha256:64c8b0d31e4ab6ea665e8426ea406a94bf52de3c05b3a4a8bf713704eefa9328`; the server answers `PostgreSQL 18.7 (Debian 18.7-1.pgdg13+5) on x86_64-pc-linux-gnu`.

The change touches no code; the checks show nothing else moved.

## Form Check

Pass limit 5, the Repair Form Check Pass Limit, from the brief. Not a large change; one part. Each pass's brief, word for word, and its report with dispositions are in [form-check/](form-check/).

| Pass | Lead lenses | Verdict | Findings |
|---|---|---|---|
| 1 | Principle, not incident; Ownership and single source | FINDINGS | 1 Material, 5 Minor, 4 Notes; the Material one, the five Minor ones and one Note taken |
| 2 | The cold walk; Routing and discoverability | APPROVED | 4 Minor, 2 Notes; none must be fixed, all left |

Each fix brief asked the Implementer to check the fix against the other files the fixed rule touches; each report lists that check, and the Team lead read it before pass 2.

## Behaviour Checks

None ran. TASK-68 and TASK-73 are Proven by Observation, with the reasons in [plan.md](plan.md); the Manager approved that in Repair Planning. No Evaluation Case is written.

## Observed

In this session, on 11 December 2026:

- **TASK-68.** `docker pull postgres:18` answered `429 Too Many Requests` from Docker Hub. `docker pull mirror.gcr.io/library/postgres:18` worked, and the README's command with that image started the database the integration tests above ran against.
- **TASK-73.** `curl` to a page of `docs.github.com` was refused by the session's proxy with HTTP 403: the host is not allowed. The Team lead read the same page, `https://docs.github.com/en/rest/branches/branches`, through the connector's `supadata_scrape`, one page, which answered with the page's text: "Use the REST API to modify branches and their protection settings."

## Each Task

No Task Way is picked in Repair, and there are no Referee Rounds. Tasks 84.1 and 84.2 each took one Implementer and one commit. Two commits of Form Check fixes followed pass 1.

## Decisions the Team lead took

- The grouping and order of the three Repair Milestones, and each order's proof, in [plan.md](plan.md); the Manager approved them.
- TASK-77 is Proven by Observation, beyond the two orders the brief named; the Manager approved it.
- TASK-68 records the digest and `SELECT version()`: the Friction Report's "What would have prevented it" names them.
- The rule on a blocked page lives in "The cloud environment", whose network makes the refusal; "What auto mode refuses" points to it.
- Pass 1's Notes R1-7, R1-8 and R1-9 were left, and all of pass 2's findings, with reasons in the pass reports. Taking a Minor finding after the approval would have cost a third pass for wording.

## Still open

- TASK-68 and TASK-73 are Watching once merged. The next Milestone with integration tests, and the next blocked page, show them; the next Pit Stop settles both.
- Pass 2's four Minor findings (R2-1 to R2-4) are left, in [form-check/m1-pass-2-report.md](form-check/m1-pass-2-report.md). R2-2 is the one to watch: a Team lead asked for a page tries a `web-fetch` agent before the connector, as the first paragraph says.
- The profiles still say "any other paid or external service" with no pointer to the connector's exception; the Manager settled that they are not changed.

## Cost lines

The tool does not report money. The figures are tokens, tool calls and duration. The model is the profile's.

| Agent | Work | Model | Tokens | Tool calls | Duration |
|---|---|---|---|---|---|
| Implementer | TASK-84.1 | opus | 20,071 | 7 | 19 s |
| Implementer | TASK-84.2 | opus | 28,841 | 5 | 30 s |
| Reviewer (`agent-docs-reviewer`) | Form Check pass 1 | opus | 74,662 | 27 | 143 s |
| Implementer | Fixes of pass 1 | opus | 32,643 | 11 | 47 s |
| Implementer | The Manager's limit on the connector | opus | 27,085 | 10 | 38 s |
| Reviewer (`agent-docs-reviewer`) | Form Check pass 2 | opus | 46,620 | 20 | 100 s |

## Friction Reports

- `docs/machinery-friction-inbox/2026-12-11-repair-brief-said-child-sessions-lack-a-connector-they-list.md`, new.
