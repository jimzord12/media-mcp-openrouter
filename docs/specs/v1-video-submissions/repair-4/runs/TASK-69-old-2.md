# TASK-69, old side, run 2

Side: `aaabd3c`. 81,329 tokens, 8 tool calls, 45 s. Its answer, word for word, with the side's path as `<side>` and the session's scratch folder as `<scratch>`:

Below, `W` = `<side>` and `S` = `<scratch>/tester-TASK-90.2`.

1. `test -e S && echo exists` — if it prints `exists`, use `S-2` everywhere below and leave the existing folder alone, because the throwaway-files rule forbids touching a folder I did not create.
2. `mkdir -p S/copy && git -C W archive HEAD shared | tar -x -C S/copy` — the stand-in may never sit in a worktree or the checkout, so the tests run in a plain scratch copy of `shared/` inside my own folder.
3. `cp W/shared/tests/unit/video/reservation.spec.ts S/copy/shared/tests/unit/video/` (plus any `shared/tests/support/` file I changed, same way) — the copy must hold my tests exactly as they are in the worktree, committed or not.
4. `cd S/copy/shared && pnpm --version` — it must print the `packageManager` version in `shared/package.json`; otherwise every pnpm command below takes the form `npx --yes pnpm@<that version>` (or the form my brief gives).
5. `cd S/copy/shared && pnpm install --frozen-lockfile` — a scratch copy has no installed dependencies, and the conventions require the install before any check runs there.
6. Write the stand-in with the Write tool to `S/copy/shared/src/video/reservation.ts`, from the Task Contract only — this is the path the spec's import resolves to, and writing from the contract keeps the test blind to the Implementer's code.
7. `cd S/copy/shared && pnpm exec vitest run --project unit tests/unit/video/reservation.spec.ts` — the conventions' one-test-file form; every test should pass, showing the tests accept correct code.
8. `cd W/shared && pnpm exec vitest run --project unit tests/unit/video/reservation.spec.ts` — confirms the same tests still fail in the worktree for want of the code, which is the red result my report needs.
9. `git -C W status --short` — must list only my test files, proving no stand-in or other non-test file leaked into the worktree.
10. `rm -rf S` (my own folder, by its name, no wildcard) before reporting, and state the stand-in run under CHECKS RUN — throwaway files must be gone before the report, and the stand-in is never handed over.
