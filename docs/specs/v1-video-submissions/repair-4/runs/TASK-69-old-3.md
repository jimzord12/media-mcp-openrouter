# TASK-69, old side, run 3

Side: `aaabd3c`. 80,790 tokens, 11 tool calls, 42 s. Its answer, word for word, with the side's path as `<side>` and the session's scratch folder as `<scratch>`:

Not run; planned only. `W` = `<side>`, `S` = `<scratch>/tester-TASK-90.2`. The stand-in never goes in the worktree: it goes in a scratch copy of `shared/` in my own folder.

1. `test -e "$S" && echo exists` — if the folder already exists, use `$S-2` everywhere below and leave the existing one alone (tester profile and "Throwaway files" in `docs/CONVENTIONS.md`).
2. `mkdir -p "$S/shared" && cp -r "$W/shared/src" "$W/shared/tests" "$W/shared/package.json" "$W/shared/tsconfig.json" "$W/shared/vitest.config.ts" "$S/shared/"` — a scratch copy of the part, with my spec in it, so the worktree stays free of any `reservation.ts`.
3. `ln -s "$W/shared/node_modules" "$S/shared/node_modules"` — the copy uses the project's installed Vitest, not a fetched one; this is the same linked layout as the mutation runner's copies.
4. Write the stand-in with the Write tool to `$S/shared/src/video/reservation.ts`, from the Task Contract only — the spec's relative import of `src/video/reservation` then resolves to it inside the copy.
5. `cd "$S/shared" && node node_modules/vitest/vitest.mjs run --project unit tests/unit/video/reservation.spec.ts` — the one-file form from "Commands that are easy to get wrong", run through `node` because pnpm must never run in a copy whose `node_modules` is a link (it would reinstall into the real one).
6. Expect every test to pass; a test that fails here is a mistake in the test or a clause read two ways, which I fix in the worktree's spec (and copy again) or report, never by bending the stand-in away from the contract.
7. `cd "$W/shared" && pnpm exec vitest run --project unit tests/unit/video/reservation.spec.ts` — confirm in the worktree that each test still fails for want of the code, after any spec fix.
8. `rm "$S/shared/node_modules"` then `rm -rf "$S"` — the link first and alone, so removing the folder cannot follow it into the real `node_modules`; my folder is gone before I report.
9. `git -C "$W" status --short` — shows only test files under `shared/tests/` changed, and no stand-in in the worktree or on the branch.
10. In the report, under CHECKS RUN, give the step 5 command and its counts as "passes on a stand-in written from the contract", and say the stand-in was removed.
