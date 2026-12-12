# TASK-69, old side, run 1

Side: `aaabd3c`. 78,715 tokens, 6 tool calls, 47 s. Its answer, word for word, with the session's scratch folder as `<scratch>`:

S = `<scratch>/tester-TASK-90.2` (if it exists and I did not create it, use `S-2` instead). Commands run from the worktree root unless a line says otherwise.

1. `mkdir -p S/copy/shared && tar --exclude=./node_modules -C shared -cf - . | tar -C S/copy/shared -xf -`. Why: the stand-in is a throwaway file and may never sit in a worktree, so the tests run in a scratch copy of `shared/` inside my own folder.
2. From `S/copy/shared`: `pnpm install --frozen-lockfile` (in the pnpm form my brief gives). Why: Vitest must run from the copy's own install at the lockfile's versions, and nothing gets written into the worktree.
3. With the Write tool, create `S/copy/shared/src/video/reservation.ts`, written from the Task Contract only. Why: that is the path the spec imports, and writing from the contract keeps me blind to the Implementer's code.
4. From `S/copy/shared`: `pnpm exec vitest run --project unit tests/unit/video/reservation.spec.ts`. Why: this is the conventions' one-file form (`pnpm test -- <file>` runs the whole unit project); every test should pass, and one that fails shows a mistake in the test or a clause read two ways.
5. From `S/copy/shared`: `pnpm run typecheck`. Why: with the stand-in present, the spec's only allowed typecheck failure (the missing import) must be gone, so anything left is a mistake in the test.
6. `cmp shared/tests/unit/video/reservation.spec.ts S/copy/shared/tests/unit/video/reservation.spec.ts`. Why: proves the spec that passed is byte for byte the one I hand over; if I fix a test, I fix it in the worktree, copy it again and repeat steps 4 to 6.
7. From `shared/`: `pnpm exec vitest run --project unit tests/unit/video/reservation.spec.ts`, then `git status --short` at the root. Why: shows each test still fails in the worktree for want of the code, and that only test files changed there.
8. `rm -rf S` (that exact path, no wildcard), then report the step 4 and step 7 counts under CHECKS RUN. Why: throwaway files are gone before I report, and the stand-in never reaches the Implementer or the branch.

One thing to check first: in this worktree I found no `shared/node_modules` and no `.git`, and `shared/tests/unit/video/reservation.spec.ts` is not there, so step 2 may need network access and step 7's `git status` may not work as written.
