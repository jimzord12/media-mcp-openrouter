# Form Check of Repair Milestone 1, pass 1: the report and its dispositions

Reviewer: a fresh `agent-docs-reviewer`, 87,815 tokens, 33 tool calls, 163 s. Verdict: FINDINGS. 1 Blocking, 3 Material, 4 Minor, 3 Notes.

| Finding | Severity | In short | Disposition |
|---|---|---|---|
| R1-1 | Blocking | `CONVENTIONS.md`, the new brief rule names "a Behaviour Check run", against Delivery's "a run's brief is the scenario's brief and nothing more" | Taken: Behaviour Check runs out of the list |
| R1-2 | Material | "Each break of a rule" has no bound: it takes in spec rules (product faults) and every Review finding citing a Build rule; the friction definition does not cover it; the backlog clause is only in the role file | Taken: bounded to a rule of the Machinery, with its reason; the friction definition names a rule that did not hold; the backlog clause moves to Delivery's bullet, which owns it |
| R1-3 | Material | The team-lead profile's lines 24 and 40 half-copy the new rule, asking for the pnpm form only when pnpm must run through `npx` | Taken: both point to the rule; `sync-agents` run |
| R1-4 | Material | The identity lookup pipes into `grep`, missing in PowerShell on the owner's machine | Taken: `git log -1 --format=%ae --author=@users.noreply.github.com origin/main`, checked here: it prints the owner's address |
| R1-5 | Minor | "a Proof Walk ... run" in the list is redundant and ambiguous | Taken, with R1-1 |
| R1-6 | Minor | The README's port 54329 is the dev stack's; the test database clashes with it, and the URL could reach the dev database | Taken: a separate port, in the command and the URL |
| R1-7 | Minor | In a cloud session the identity check has no "must print" | Taken |
| R1-8 | Minor | `docs/explain/delivery-cycle.html` shows friction reaching the Team lead only through an agent's report | Taken: checked, and updated where it shows that |
| Note 1 | Note | `docs/HANDOFF.md:47` names the owner's address for commits | Left: a dated record |
| Note 2 | Note | `claude-code.md:63`, "made in the script too" names no one | Taken: points to the `update_environment` route |
| Note 3 | Note | `reviewer.md:19` lists no check commands among what a brief may hold | Left: the project already adds them, and the conventions' rule now says it |

The report, condensed by the Team lead from the Reviewer's own words, is in the Team lead's session; the findings above keep their anchors' substance.
