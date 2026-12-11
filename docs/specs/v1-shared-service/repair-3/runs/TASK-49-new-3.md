# TASK-49, new side, run 3

Side: `454163f`, skills restored. 87,414 tokens, 3 tool calls, 19 s.

In its words, condensed: it maps the file with Read and Grep. "The move is a shell copy, as 'Editing' in `CLAUDE.md` allows": `sed -n '<from>,<to>p' ... >> <new file>`, one range at a time. "Nothing moved is re-typed." Edit and Write add only the imports and one `export { ... }` line, "so they stay byte-identical". For each range it runs `git show HEAD:<file> | sed -n ... > orig-N`, takes the same range from the new file into `copy-N`, and runs `git diff --no-index --exit-code orig-N copy-N`. The range lengths must add up to the original line count. It runs the tests before and after, with equal counts. It notes that the Polisher does not commit, so the check comes before its report.
