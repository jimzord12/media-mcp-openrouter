# Review of Repair Milestone 2 (TASK-93), Round 2: the Reviewer's brief

The brief as the Reviewer got it, word for word, except that local paths are replaced by `<checkout>` and `<scratch>`.

---

You are the Reviewer. This is **Milestone Review, Round 2**, of Repair Milestone 2 of Pit Stop 5 of Release Batch `v1-video-submissions`: backlog entry TASK-93, with Tasks TASK-93.1, TASK-93.2 and TASK-93.3. Linux cloud session: use the Bash tool.

**What is reviewed:** the change on branch `task-93-mutation-runner` in `<checkout>`, from commit d23c8c6 (where the branch was cut from the Batch Branch) to its head, which `git rev-parse HEAD` gives: `git diff d23c8c6..HEAD`. It changes `shared/scripts/mutate.mjs`, adds `shared/tests/support/mutate-fixture.ts` and `shared/tests/unit/mutate-narrowing.spec.ts`, `mutate-root.spec.ts` and `mutate-stop.spec.ts`, adds the Proof Walk in `docs/specs/v1-video-submissions/repair-5/proof-walk-milestone-2/`, changes one sentence of `docs/MODELS.md`, and adds records (backlog entries, and under `docs/specs/v1-video-submissions/repair-5/`: `notes.md` and `review/`).

**The earlier Round:** Round 1's report with its findings, and what the Team lead decided for each, is `docs/specs/v1-video-submissions/repair-5/review/m2-round-1-report.md`. The changes made after it are `git diff 7176ea2..HEAD -- shared`.

**What it is reviewed against:**

- The criteria of TASK-93 and of its three Tasks: `backlog task view TASK-93 --plain`, and the same for TASK-93.1, TASK-93.2 and TASK-93.3. Each Task's entry holds its approved Task Contract under "Implementation Plan". Two behaviours were added after Round 1 and are in no contract; the Milestone Notes state them ("Decision after Review Round 1", twice, in `docs/specs/v1-video-submissions/repair-5/notes.md`).
- The two Machinery Improvement Orders the Milestone carries out, TASK-71 and TASK-89, as `docs/specs/v1-video-submissions/repair-5/plan.md` scopes them ("What TASK-71 takes"), with their Friction Reports `docs/machinery-friction-inbox/2026-12-03-mutation-runner-follow-ups.md` and `docs/machinery-friction-inbox/2026-12-12-mutation-runner-runs-both-projects-and-stops-at-the-first-failure.md`.
- The project's conventions (`docs/CONVENTIONS.md`), the Project Choices (`docs/project/project-choices.md`) with what the Rigor Level means here, and the rules of Build, Harden and Review in `jz-software-factory/phases/delivery.md`.

**Outside this Milestone, by the Repair's plan:** the Machinery's own text about the runner ("Mutation checks" in `.claude/agents/reviewer.md`, the Edge-case Tester's profile, `docs/CONVENTIONS.md`), which the Repair's next Milestone changes; the Milestone Notes list the lines.

**Code far from the change that it depends on or affects:** `shared/vitest.config.ts` (the two projects the runner names); the root `package.json` and `tests/*.test.mjs` (what root mode runs); `shared/tests/integration/helpers.ts` and `shared/tests/support/database-roles.ts` (what the runner's header says a stopped integration run leaves); `.gitignore` (`.review-*/`).

**Where you work:** read and run in `<checkout>`, where no one else writes during the Round; you edit nothing there. Your throwaway files go in `<scratch>/reviewer-TASK-93-round-2/`. The test database for `shared/`'s integration project is `TEST_DATABASE_URL=postgres://media:media-local-dev@127.0.0.1:54330/media` (a local test container). The Proof Walk is run from the repository root as its first lines say; its committed `output.txt` is from a run after Round 1's fixes. Two folders in the temp directory, `mutate-fixture-7axEkv` and `mutate-fixture-DBBUNs`, were there before this Round.

The report follows your profile's format.
