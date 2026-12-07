---
id: TASK-23.3
title: CI fails when a workflow other than release.yml holds an environment key
status: In Progress
assignee: []
created_date: '2026-12-07T21:04:16Z'
updated_date: '2026-12-07T21:26:28Z'
labels: []
dependencies: []
parent_task_id: TASK-23
ordinal: 28000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Task 3 of Milestone 1 (TASK-23). Spec 4.1 (Only release.yml may hold an environment: key), trust-table rows T15 and T18; part of P1. Files: scripts/check-workflows.mjs; tests: tests/check-workflows.test.mjs and its fixtures.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The check passes on the repository's own .github/workflows, and runs in the root npm test, which CI's Sites Worker job runs. Proof: node --test tests/check-workflows.test.mjs
- [ ] #2 It fails on a fixture workflow, not named release.yml, that holds environment: production. Proof: the same test
- [ ] #3 It fails whatever the key's value or form: environment: ${{ inputs.x }}, and the mapping form with name:. Proof: the same test
- [ ] #4 It passes a fixture release.yml that holds the key, and names the offending file when it fails. Proof: the same test
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
TASK CONTRACT (TASK-23.3), approved by the Team lead on 2026-12-07

Task: CI fails when a workflow other than release.yml holds an environment key. Task Way: Contract First. Rigor: balanced, and this check guards the `production` Environment, so it fails closed. Spec: docs/specs/v1-shared-service/spec.md section 4.1 ("Only `release.yml` may hold an `environment:` key"), rows T15 and T18.

Files: the checker `tests/support/check-workflows.mjs` (Implementer); the test `tests/check-workflows.test.mjs` (Tester). No other file changes. The checker uses the `yaml` package (2.9.1, root devDependency) and Node built-ins only. It has no command-line entry and no workflow runs it; it runs in CI because the test file runs in the root `npm test` (`node --test`), which CI's "Sites Worker" job runs. `node --test` does not collect `tests/support/check-workflows.mjs` as a test (it does not match a test-file pattern).

## Clauses

C1. Export. `tests/support/check-workflows.mjs` exports exactly one named function, `checkWorkflows(dir)`, and no default export. `dir` is a string path (absolute or relative to the process's cwd) to a workflows directory. It is `async`: it returns a Promise.

C2. Result. The Promise resolves to an array of offences, one per offending file, sorted by `file` in ascending code-unit order (`a < b`). A file that does not offend does not appear. Each offence is a plain object with exactly these keys:
- `file`: the file's base name, for example `"deploy.yml"` (no directory part).
- `reason`: `"environment-key"` or `"unparseable"`.
- `message`: one line that contains the base name and says why. For `environment-key` it contains the words `environment key`; for `unparseable` it contains the word `parse` (for example `deploy.yml: holds an environment key; only release.yml may` and `broken.yml: cannot be parsed as YAML: <parser's first error>`).
A file that is unparseable is reported once, with reason `unparseable`, and not also as `environment-key`. A file with several environment keys is reported once.

C3. Scan. It reads every entry directly in `dir` whose name ends in `.yml` or `.yaml`, compared case-insensitively (`CI.YML` is scanned). It does not recurse into subdirectories, and an entry that is a directory is skipped even when its name ends in `.yml`. Entries with any other name (`notes.md`, `ci.yml.bak`, `README`) are ignored. An entry ending in `.yml`/`.yaml` that cannot be read (for example a broken symbolic link) offends with reason `unparseable`.

C4. Offence rule. A scanned file offends with reason `environment-key` when, in any YAML document of the file, any mapping at any depth, including mappings inside sequences and inside flow collections, has a key whose parsed value is exactly the string `environment` (quotes and escapes resolved, case-sensitive), whatever the key's value: a string, an expression, a mapping, a sequence, a number, or null/empty. Each of these offends, in a file named for example `deploy.yml`:
  a. Plain value at job level: `jobs: { deploy: { runs-on: ubuntu-latest, environment: production } }` written in block style.
  b. Expression value: `environment: ${{ inputs.x }}` at job level.
  c. Mapping form: `environment:` with nested `name: production` (and optionally `url:`).
  d. Null value: `environment:` with nothing after it.
  e. Top-level key: `environment: production` beside `on:` and `jobs:`.
  f. Quoted key: `"environment": production` or `'environment': production`.
  g. Escaped key: `"environ\x6dent": production`.
  h. Flow mapping: `steps: [ { environment: x } ]` or `with: { environment: x }`.
  i. Deep key: a step's `with:` mapping holding `environment: x`, e.g. `steps:` / `- uses: some/action@v1` / `  with:` / `    environment: x`.
  j. Second document: a file whose first document (`on: push` ...) is clean, followed by `---` and a second document holding `environment: production`.

C5. Not an offence. A file whose only appearances of the word are these does not offend:
  a. A comment: `# environment: production`.
  b. A string value: `run: 'echo "environment: production"'` (quoted as a whole: written unquoted, that line is not valid YAML and the file offends under C7), `name: environment`, or the word inside a block scalar (`run: |` with a line `environment: production`).
  c. The key `env:` itself. C4 still holds inside it: `env: { environment: x }` offends, `env: { ENVIRONMENT: x }` does not.
  d. The key `environments:` or `environment_name:` or `my-environment:`.
  e. The key `Environment:` or `ENVIRONMENT:` (case differs).

C6. Exemption. Only a file whose base name is exactly `release.yml` may hold the key: `release.yml` holding any form in C4 does not offend. `release.yaml`, `Release.yml`, `RELEASE.YML`, `release.yml.yml` and `my-release.yml` get no exemption and offend under C4. The exemption covers only the key: an unparseable `release.yml` still offends under C7.

C7. Unparseable (fail closed). A scanned file offends with reason `unparseable` when the `yaml` package reports any error for any of its documents (for example an unclosed flow mapping `on: { push`, a tab used for indentation, or a duplicate key in one mapping), or the file cannot be read as UTF-8 text. Parser warnings alone are not errors. An empty file, or a file holding only comments, parses and does not offend.

C8. Directory errors. `checkWorkflows` rejects (the Promise rejects with an `Error`) when `dir` does not exist or is not a directory; the error's message contains the path as given. An existing directory with no `.yml`/`.yaml` files, or no entries at all, resolves to `[]`.

C9. No side effects. It writes nothing, changes no file, prints nothing, and makes no network call.

C10. The repository is clean. `checkWorkflows(<repo root>/.github/workflows)` resolves to `[]` on the repository as it is (today `ci.yml` and `agents.yml`; `release.yml` arrives in a later Task and is exempt by C6). The test file asserts this with `assert.deepEqual(result, [])`, so a failure prints the offending file names and messages.

C11. Fixtures. The tests build their fixture workflow directories in a temporary directory (`mkdtemp(join(tmpdir(), ...))`, as `tests/sync-agents.test.mjs` does) and remove them afterwards. No fixture workflow file is committed, so neither GitHub nor C10 can read one.

## Criteria traced to clauses

1. Passes on the repository's own `.github/workflows` and runs in root `npm test`: C10, C1, and the Files paragraph.
2. Fails on a fixture not named `release.yml` that holds `environment: production`: C4a, C4e, C2, C11.
3. Fails whatever the value or form (`${{ inputs.x }}`, mapping with `name:`): C4b, C4c, with C4d, C4f-j for the other forms.
4. Passes a fixture `release.yml` holding the key, and names the offending file on failure: C6, C2 (`file` and `message`), C10.

## Decisions

- D1. The export is `checkWorkflows(dir)`, async, returning offences sorted by `file`: a test can assert an exact array with `deepEqual`, and an async API fits the reading of many files.
- D2. One offence per file, with `reason` from a fixed set and a human `message`: a test asserts `file` and `reason` exactly and matches `message` loosely, so wording can change without breaking tests.
- D3. The key is matched on its parsed value, not its source text: a quoted or escaped key cannot dodge the check (C4f, C4g), and a comment or string cannot trip it (C5).
- D4. The rule spans every document and every depth, not only `jobs.<id>.environment`: the spec says "any `environment:` key", and checking where GitHub reads it would leave forms GitHub may read later. Cost: a harmless `with: { environment: ... }` input of an action outside `release.yml` is refused too (C4i); such a workflow is rewritten or the rule is revisited by the owner.
- D5. The extension is matched case-insensitively, the exemption name exactly: scanning more files fails closed; exempting fewer fails closed.
- D6. Duplicate keys and any parser error count as unparseable: GitHub's parser and `yaml` may disagree on a broken file, so the check does not guess what GitHub would read.
- D7. A missing directory or a path that is not a directory rejects instead of resolving to `[]`: a check pointed at the wrong place must not pass silently. An empty existing directory resolves to `[]`.
- D8. Directories with a `.yml` name are skipped, since GitHub reads only files; an unreadable `.yml` entry (such as a broken link) offends, to fail closed.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Way Signals: 1 no. 2 yes (it guards which workflow may reach the production Environment; an unsure answer is a yes). 3 no. 4 yes. 5 no. Task Way: Contract First (signal 2).

Task start: commit 68e7ddfc26f65fe8882898a20d5b521d7d5bf91e of task-23-release-workflow, 2026-12-07T21:19Z (the first Assignment, Task Contract Writing).

Files changed from the cut: the checker is tests/support/check-workflows.mjs, not scripts/check-workflows.mjs, because it parses YAML with the yaml package, which the Manager allowed under tests/ only.

The contract's examples C5b and C5c were corrected by the Team lead before Refereeing: both Engineers reported that C5b's unquoted run: line is not valid YAML (it offends under C7) and the Tester that C5c's 'any content' contradicted C4. Both had already built and tested to the corrected reading, so no rework was needed. Referee Rounds: 1 (green). Checks by the Team lead: the checker read in full; npm test at the root, 144 tests, 144 pass. Agents (role, Assignment, model, tokens, money, tool calls, duration): Implementer, Task Contract Writing, opus, 86572, not reported, 7, 66 s. Tester, Blind Test Writing, opus, 103882, not reported, 16, 201 s. Implementer, Code Writing, opus, 89358, not reported, 9, 86 s. Referee, Round 1, opus, 78952, not reported, 4, 20 s.
<!-- SECTION:NOTES:END -->
