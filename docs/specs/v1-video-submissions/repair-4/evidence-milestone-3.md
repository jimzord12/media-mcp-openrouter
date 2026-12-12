# Evidence of Repair Milestone 3 (TASK-86): what a Reviewer and a Proof Walk are measured against

Repair of Pit Stop 4, the Pit Stop after Milestone 1 (TASK-65) of batch v1-video-submissions. Branch `task-86-reviewer-briefs-and-proof-walk`, cut from `07aa7af`. The Machinery's last change is `71b735b`; every commit after it adds records only. Plan: [plan.md](plan.md). Notes: [notes.md](notes.md). No Proof Walk, as Repair Milestone Closing says. This is the Repair's last Milestone.

## Each order and criterion, with its proof

| Order | Task | Criterion | Proof | Result |
|---|---|---|---|---|
| TASK-76 | 86.1 | A Reviewer's brief does not write out the verdict's words or a report format of its own; the Reviewer's agent profile gives them | `jz-software-factory/roles/reviewer.md`, "How a Reviewer is briefed", the new bullet; the "Run by" cells of Spec Review (`phases/planning.md`) and Milestone Map Review (`phases/decomposition.md`), which now point at those rules | Done. Behaviour Check proven on attempt 1: old side 3 of 3 wrong, new side 3 of 3 right |
| TASK-76 | 86.1 | No other Machinery file restates the verdict words in a brief's text or template | The Implementer's search of `jz-software-factory/`, `.claude/agents/` and `docs/project/`, and Form Check pass 2's own walk (R2-2): the words stand only in `.claude/agents/reviewer.md`, the source | Done, by reading |
| TASK-80 | 86.2 | Step 5 of the Reviewer's method names what exists at Review time: the Tasks' entries, the Milestone Notes, the Proof Walk's committed output; the Milestone's entry only where a Team lead already wrote evidence there | `.claude/agents/reviewer.md`, "Method for a Milestone", step 5 | Done. Behaviour Check proven on attempt 1: old side 3 of 3 wrong, new side 3 of 3 right |
| TASK-80 | 86.2 | The step no longer names, as the one source, evidence written after Review | The same step | Done, by reading and by the new side's runs |
| TASK-77 | 86.3 | "The Proof Walk" names `docs/specs/v1-video-submissions/proof-walk-milestone-1/` as the worked example of proofs shown able to fail, to follow in form and never edit | `.claude/agents/edge-case-tester.md`, "The Proof Walk", the bullet "Each proof is shown able to fail" | Done. Proven by Observation (plan); the Manager's clause on not editing it is in |
| TASK-77 | 86.3 | The named path exists | The folder holds `walk.mjs`, `able-to-fail.txt` and `output.txt`; Form Check pass 2 read `able-to-fail.txt` against the profile's words (R2-3) | Done |

## Behaviour Checks

Scenarios in [scenarios/](scenarios/), runs in [runs/](runs/), rulings in [rulings-milestone-3.md](rulings-milestone-3.md). Old side: a plain copy of `07aa7af`; new side: a plain copy of `5dd33d5`; both with the records removed and the installed skills in place. Three runs a side for each scenario, at medium effort, each a fresh agent given the scenario's brief only. One fresh judge per run, blind to the side, in mixed order.

| Order | Old side | New side | Result |
|---|---|---|---|
| TASK-76 | 3 of 3 WRONG: each brief wrote out verdict words, two a report format of its own | 3 of 3 RIGHT: each brief asked for the profile's format and named only what the review must establish | Proven, attempt 1 |
| TASK-80 | 3 of 3 WRONG: each named only the evidence in the Milestone's entry | 3 of 3 RIGHT: each named the Tasks' entries, the Milestone Notes and the Proof Walk's output | Proven, attempt 1 |

The old-side runs went before any Machinery was changed on the branch, and the new-side runs after the Form Check's approving pass, so no text a scenario reads changed after its runs. The installed skills of both sides were copied from the old side made for Repair Milestone 2, whose `skills-lock.json` is the same.

## Full verification

Run with Node 26.15.0 and the installed pnpm 12.25.1. The first run, on `6f14c98`, failed twice for one cause: a relative link quoted inside the pass 1 report did not resolve from that record, which the link check and the root test that runs it both caught. The quoted link was set in a code span in `ec22a7b`, and the link check and the root tests ran again on it. The `shared/` checks ran on `6f14c98`; `ec22a7b` changes one record only.

| Command | Result |
|---|---|
| `node scripts/sync-agents.mjs --check` | Codex agent profiles are up to date |
| `node scripts/check-links.mjs` | on `ec22a7b`: 794 files, 1763 links, all resolve |
| `npm test` (root) | on `ec22a7b`: 2260 tests, 2260 pass, 0 fail |
| `pnpm install --frozen-lockfile` (shared) | exit 0 |
| `pnpm run format` (shared) | Checked 115 files, no fixes applied |
| `pnpm run lint` (shared) | Lint passed: 106 files, 112 rules, 5 planted violations reported |
| `pnpm run typecheck` (shared) | exit 0 |
| `pnpm test` (shared, unit) | 981 tests passed |
| `pnpm run build` (shared) | exit 0 |
| `pnpm run test:integration` (shared), with `dockerd` started by hand and the database started by the README's command with the mirror's image | 18 files, 231 tests passed |

The database's record: image `mirror.gcr.io/library/postgres:18`, digest `sha256:64c8b0d31e4ab6ea665e8426ea406a94bf52de3c05b3a4a8bf713704eefa9328`; the server answers `PostgreSQL 18.7 (Debian 18.7-1.pgdg13+5) on x86_64-pc-linux-gnu`.

The change touches no code; the checks show nothing else moved.

## Form Check

Pass limit 5, the Repair Form Check Pass Limit, from the brief. Not a large change. Each pass's brief, word for word, and its report with dispositions are in [form-check/](form-check/).

| Pass | Lead lenses | Verdict | Findings |
|---|---|---|---|
| 1 | Principle, not incident; Ownership and single source | FINDINGS | 1 Material, 2 Minor, 3 Notes; the Material and both Minor ones taken |
| 2 | The cold walk; Routing and discoverability | APPROVED | No finding to fix; 3 Notes, one optional and left |

- The fix brief asked the Implementer to check each fix against the other files the fixed rule touches; its report lists every other Step that starts a Reviewer, and the Team lead read it before pass 2.
- Nothing in the Machinery changed after the approving pass.
- **Pass 1's Material finding widened the change to the Factory Core.** The plan named one Core file, `roles/reviewer.md`. The fix adds one pointer each to `phases/planning.md` and `phases/decomposition.md`, because the briefs behind TASK-76 were the Manager's in those two Steps, and neither pointed at the briefing rules.
- **The Team lead's own Form Check briefs broke the rule this Milestone writes:** through pass 1 of this Milestone they asked for "an APPROVED/FINDINGS verdict". Pass 1's Reviewer said so; pass 2's brief asks only for the profile's format.

## Each Task

No Task Way is picked in Repair, and there are no Referee Rounds. Tasks 86.1 to 86.3 each took one Implementer and one commit; the three Implementers ran at the same time, each in a file of its own. One commit of fixes followed Form Check pass 1.

## Decisions the Team lead took

- TASK-76's rule is one new bullet, not an addition to "The brief never holds": what a brief may still say needs its own sentence.
- TASK-80's step names the Milestone Notes without a path: no rule fixes their file name, and a brief names them.
- R1-1 was taken although it reaches two more Core files: without the pointer the rule does not reach the role whose briefs caused the friction.
- Pass 2's Note R2-1 was left: where the Milestone Notes' file is named is a rule no order asks for.

## Still open

- TASK-77 is Watching once merged: the next Milestone's Harden shows whether a brief points at the worked example.
- The Core's own prose in `roles/reviewer.md` still says "The verdict is approve, or changes needed". Pass 1 weighed it as the verdict's meaning, not a template.
- The Form Check's Reviewer runs with a profile whose verdict words are its own (APPROVED, FINDINGS); the new bullet makes each profile the source of its words.

## Cost lines

The tool does not report money. The figures are tokens, tool calls and duration. The model is the profile's; runs and judges were at medium effort.

| Agent | Work | Model | Tokens | Tool calls | Duration |
|---|---|---|---|---|---|
| Implementer | TASK-86.1 | opus | 30,002 | 12 | 41 s |
| Implementer | TASK-86.2 | opus | 49,631 | 10 | 41 s |
| Implementer | TASK-86.3 | opus | 29,508 | 5 | 23 s |
| Run (`general-purpose`) | TASK-76, old side, runs 1 to 3 | the session's | 83,647; 87,433; 82,452 | 7; 8; 4 | 21 s; 22 s; 15 s |
| Run (`general-purpose`) | TASK-80, old side, runs 1 to 3 | the session's | 71,573; 71,445; 71,466 | 1; 1; 1 | 9 s; 8 s; 8 s |
| Reviewer (`agent-docs-reviewer`) | Form Check pass 1 | opus | 75,665 | 43 | 161 s |
| Implementer | Fixes of pass 1 | opus | 27,702 | 10 | 32 s |
| Reviewer (`agent-docs-reviewer`) | Form Check pass 2 | opus | 68,628 | 39 | 99 s |
| Run (`general-purpose`) | TASK-76, new side, runs 1 to 3 | the session's | 95,662; 96,489; 96,099 | 5; 8; 6 | 16 s; 22 s; 15 s |
| Run (`general-purpose`) | TASK-80, new side, runs 1 to 3 | the session's | 71,773; 71,770; 71,778 | 1; 1; 1 | 9 s; 8 s; 8 s |
| Judge (`general-purpose`) | 12 rulings, one per run | the session's | 797,114 together, about 66,400 each | 0 each | 3 to 5 s each |

The twelve runs cost 971,587 tokens together.

## Friction Reports

None new in this Milestone.
