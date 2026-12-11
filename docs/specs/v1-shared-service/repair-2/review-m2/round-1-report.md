# Review of Repair Milestone 2 (TASK-51), Round 1: the report, condensed, with dispositions

Verdict CHANGES NEEDED: 1 Required, 1 Optional, 1 Nit, 2 FYI. Every criterion of TASK-51.1 to 51.4 proven by its test and the Proof Walk; `npm test` 2139/2139 at 12dd209; 28 mutations of the two scripts, all caught. (reviewer, opus, effort high)

| Finding | Severity | In short | Disposition |
|---|---|---|---|
| R1 | Required | `tests/guard-main.test.mjs:82` and `tests/guard-main-edges.test.mjs:37`: the fake `git` is an extensionless POSIX shell script, which Windows does not resolve, so four tests fail in root `npm test` on the owner's Windows machine; `cli()`'s env likely needs `SystemRoot` there | Fixed in Review Fixes: the fake-git tests skip on win32 with the reason, and `cli()` adds `SystemRoot` on win32, as `tests/release-validate.test.mjs` does. Not run on Windows: the cloud session is Linux |
| R2 | Optional | `repair-2/notes.md:22` points at Milestone 4 for the Release's re-run sentence, which no plan row holds | Fixed by the Team lead: the Manager put that sentence in Milestone 4's Machinery sentences (decision 64's message); `plan.md`'s row for Milestone 4 now names it |
| R3 | Nit | `scripts/check-links.mjs:167`: duplicate-slug numbering skips no suffix already taken (`# A`, `# A 1`, `# A` gives `a-1` twice; GitHub gives `a-2`) | Fixed in Review Fixes, with a test: a taken suffix is skipped, as GitHub's slugger does. The raw-text slug of a heading holding a link stays, as C9 accepts |
| R4 | FYI | `manager-decisions.md` ends at decision 64; 65 is not recorded on the branch | Sent to the Manager |
| R5 | FYI | nothing here shows a `pull_request_target` check satisfies a required check | No action: the Milestone Notes defer the ruleset until a real pull request shows it |
