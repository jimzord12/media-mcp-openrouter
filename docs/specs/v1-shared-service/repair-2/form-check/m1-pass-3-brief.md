# Form Check of Repair Milestone 1, pass 3: the brief, word for word

Local paths replaced by placeholders. Profile `agent-docs-reviewer`. Reviewed commit 27eef37.

> Form Check, pass 3 of at most 5, of Repair Milestone 1 (TASK-50) of the Repair of the second Pit Stop of the JZ Software Factory in this repository. You are a fresh Reviewer; your role file is `jz-software-factory/roles/reviewer.md`, and the Form Check is in `jz-software-factory/phases/delivery.md` ("Form Check").
>
> - Project root: `<session checkout>`, branch `task-50-tools-as-installed`, reviewed commit 27eef37.
> - The change: the diff in `<diff file>`. Touched paths: `docs/CONVENTIONS.md` ("A new worktree", "Checks by part of the repository", "Skills") and `docs/project/claude-code.md` ("The cloud environment").
> - The intent: the change carries out these Machinery Improvement Orders. Each order asks for its Friction Report's "What would have prevented it", read in the report itself in `docs/machinery-friction-inbox/`: TASK-45 `2026-12-09-bare-npx-fetched-an-unrelated-package.md`; TASK-38 `2026-12-07-adding-a-skill-rewrites-skills-lock.md`; TASK-46 `2026-12-09-setup-script-leaves-node-26-off-the-path.md`.
> - Round 3. Lead lenses: Consolidation and fit; Timelessness and legends. Earlier rounds: the findings and dispositions of passes 1 and 2 are in `docs/specs/v1-shared-service/repair-2/form-check/m1-pass-1-report.md` and `m1-pass-2-report.md`; check that each fixed finding is fixed and that the fixes opened nothing new.
> - Decisions already settled (by the Manager): TASK-46's main fix is the cloud environment's setup script, a setting outside the repository, already approved by the owner; it writes Node 26's `PATH` line as the first line of `~/.bashrc`, before that file's early return for a non-interactive shell; it takes effect in sessions started after it, so the session you run in may still show Node 22. The setup script also undoes the restore's change to `skills-lock.json` right after it. No agent profile changes in this Milestone. Facts verified by the Team lead with `skills@1.5.0`: `add ... --skill <name> -a claude-code -y` adds only the new lock entry and without a `ref`; the restore then installs it in `.agents/skills/` and rewrites another entry (`wait-what`); a `ref` added by hand is accepted by the restore and the entry left as written.
>
> Report in your profile's format, with an APPROVED/FINDINGS verdict and each finding's severity and file:line anchor.
