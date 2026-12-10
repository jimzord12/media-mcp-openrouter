---
id: TASK-51.3
title: >-
  A guard script refuses a batch/ head into main whose head commit carries no
  version tag
status: In Progress
assignee: []
created_date: '2026-12-09T21:37:07Z'
updated_date: '2026-12-10T19:10:50Z'
labels: []
dependencies: []
parent_task_id: TASK-51
ordinal: 82000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Order TASK-27. Files: scripts/guard-main.mjs, tests/guard-main.test.mjs. Task Way: Contract First. Way Signals: 1 yes, CI calls it and a ruleset will require its result; 2 no; 3 yes, what the pull request shows when it is refused; 4 yes; 5 no.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 For base main and head batch/<name> it exits 0 when the head commit carries a tag matching ^v[0-9]+.[0-9]+.[0-9]+$ (the form scripts/release-validate.mjs accepts). Proof: tests/guard-main.test.mjs on a temporary Git repository
- [ ] #2 For base main and head batch/<name> with no such tag on the head commit it exits 1, and its message names the branch and says the Release's version tag is missing. Proof: tests/guard-main.test.mjs
- [ ] #3 For any other head branch, or any base but main, it exits 0. Proof: tests/guard-main.test.mjs
- [ ] #4 It reads the base, the head branch and the head commit from the pull request's GitHub Actions environment, and refuses (exit 1) when one is missing. Proof: tests/guard-main.test.mjs
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Task Contract, TASK-51.3, approved by the Team lead

Files: `scripts/guard-main.mjs`, `tests/guard-main.test.mjs` (temporary Git repositories made by the tests in `mkdtemp` directories, removed afterwards). Shape of `scripts/check-links.mjs`: ESM, exports its functions, runs as a CLI only when invoked directly (`process.argv[1]` is this file). Only `node:` builtins; no new dependency.

## Interface

- **E1** `export const VERSION_TAG: RegExp`, `/^v[0-9]+\.[0-9]+\.[0-9]+$/`: the same pattern as `VERSION` in `scripts/release-validate.mjs`, repeated, not imported (that module does not export it, and changing it is outside this Task's files). A test may assert `VERSION_TAG.source` equals that pattern's source.
- **E2** `export const HEAD_SHA_VAR = 'PR_HEAD_SHA'`: the env var the workflow (TASK-51.4) sets from `${{ github.event.pull_request.head.sha }}`.
- **E3** `export function guardApplies(base: string, head: string): boolean`: C3.
- **E4** `export function versionTagsOn(lsRemoteOutput: string, sha: string): string[]`: C5. Pure; no Git.
- **E5** `export async function readRemoteTags(remote = 'origin', cwd = process.cwd()): Promise<string>`: C6. Resolves with the stdout of `git ls-remote --tags <remote>`; rejects with an `Error` on any Git failure.
- **E6** `export async function guardMain(env: object, { remote = 'origin', readTags = readRemoteTags } = {}): Promise<{ code: 0 | 1, message: string }>`: C1 to C8. Never rejects: any failure becomes `code: 1` (C8). `readTags(remote)` is called at most once, and only in C7. `message` has no trailing newline and is one or two lines.
- **E7** CLI: `node scripts/guard-main.mjs [remote]`. `remote` defaults to `origin` and may be a remote name, URL or path to a repository (the tests pass the path of a local bare repository; the workflow passes nothing). It runs `guardMain(process.env, { remote })`, writes `message` plus `\n` to stdout when `code` is 0 and to stderr when it is 1, and sets `process.exitCode = code`. Its working directory is used for Git (the checkout, in CI).

## Clauses

- **C1 Inputs.** The base is `GITHUB_BASE_REF`, the head branch `GITHUB_HEAD_REF`, the head commit `PR_HEAD_SHA` (E2). Each is read from `env` exactly as given (no trimming, no case change). An input that is absent, not a string, or `''` is missing. `GITHUB_SHA` is never read (it is not the head commit: under `pull_request` it is the merge commit, under `pull_request_target` the base branch's last commit).
- **C2 Missing or malformed input refuses.** Checked first, before C3, for every pull request: when any input is missing, `code` 1 and `message` `guard-main: refused: missing <names> in the pull request's environment`, `<names>` the missing variables' names, joined by `, `, in C1's order. When all are present but `PR_HEAD_SHA` does not match `/^[0-9a-f]{40}([0-9a-f]{24})?$/` (lower-case full SHA-1 or SHA-256), `code` 1 and `message` `guard-main: refused: PR_HEAD_SHA is not a full commit SHA`. `readTags` is not called.
- **C3 Which pull requests.** The guard applies only when base `=== 'main'` and head starts with `batch/` (case-sensitive; `batch/` alone counts; `Batch/x`, `main ` and `refs/heads/main` do not).
- **C4 Not applied.** When C3 does not apply: `code` 0, `message` `guard-main: does not apply (base <base>, head <head>); allowed`. `readTags` is not called.
- **C5 Tags on the head commit.** `versionTagsOn` reads `git ls-remote` output: lines `<sha>\t<ref>`, split on `\n` (a trailing `\r` is stripped); blank or malformed lines and refs not under `refs/tags/` are ignored. A line counts when its SHA equals `sha` exactly and its tag name (the ref without `refs/tags/` and without a trailing `^{}`) matches `VERSION_TAG`. So a lightweight tag (plain line) and an annotated tag (peeled `^{}` line) both count; an annotated tag's own object SHA on the plain line never equals a commit SHA. It returns the names in order of first appearance, without duplicates. `v1.2`, `v1.2.3-rc1`, `V1.2.3`, `release-1` never count; a version tag on another commit does not count.
- **C6 Reading the tags.** `readRemoteTags` runs `git` through `execFile` (no shell) with the arguments `['ls-remote', '--tags', remote]`, in `cwd`, with `GIT_TERMINAL_PROMPT=0` added to the environment so it never waits for credentials. It works whatever the checkout's depth. A `remote` that is empty or starts with `-` rejects without running Git, with an `Error` whose message is `could not read the tags of <remote>: not a remote`. A remote with no tags resolves with `''` (not an error). Git missing, a non-zero exit, or a signal rejects with an `Error` whose message is `could not read the tags of <remote>: <first line of Git's stderr, or the error's message>`.
- **C7 Applied.** When C3 applies, `guardMain` calls `readTags(remote)` once, then `versionTagsOn(output, sha)`:
  - one or more tags: `code` 0, `message` `guard-main: <head> carries version tag <tags, joined by `, `> on its head commit; allowed`.
  - none: `code` 1, `message` two lines: `guard-main: refused: <head>: the Release's version tag is missing on its head commit <sha>.` then `Tag the commit the owner approved, as Version Tagging in jz-software-factory/phases/release.md says, then re-run this check.`
- **C8 Failure to read is a refusal.** When `readTags` rejects or throws, `code` 1, `message` two lines: `guard-main: refused: <the error's message>` then `The check could not run; re-run it once the tags can be read.` Any other unexpected throw also gives `code` 1 with a `guard-main: refused:` message. Exit code 1, not a separate 2: the criteria define 1 as refused and already use it for a check that cannot run (criterion 4), the required check reads any non-zero alike, `release-validate.mjs` (the other guard) does the same, and the message's second line tells a reader the check did not run.
- **C9 CLI arguments.** More than one argument, or one that starts with `-`: stderr `usage: node scripts/guard-main.mjs [remote]`, exit 1, no Git run.
- **C10 What is never printed.** No message holds any env value other than the base, the head branch, the head SHA and the remote; nothing from `git ls-remote`'s stdout other than matched tag names.

Note for the tests: spawn the CLI with an explicit `env` (only `PATH`, `HOME` and the inputs under test), so a CI run's own `GITHUB_BASE_REF` or `GITHUB_HEAD_REF` never leaks in; tag the head commit in a working repository and push the commit and tags to a bare repository whose path is the CLI's `remote`.

## Criteria to clauses

| Criterion | Clauses | Proof |
|---|---|---|
| #1 base `main`, head `batch/<name>`, version tag on head commit: exit 0 | E1, E5, E7, C3, C5, C6, C7 (tagged) | `tests/guard-main.test.mjs`: a bare repository with a lightweight and with an annotated `v1.2.3` on the head commit |
| #2 same, no such tag: exit 1, names the branch, says the version tag is missing | C5, C7 (none), E7 (stderr) | same: no tags; a `v*` tag on another commit; a non-version tag on the head |
| #3 any other head, or base not `main`: exit 0 | E3, C3, C4 | same, with `readTags` not called (E6 with a spy) and through the CLI |
| #4 inputs from the pull request's environment; missing one: exit 1 | E2, C1, C2, E7 | same: each of the three missing or `''`, through the CLI |
| (a refusal never passes silently) | C6, C8, C9 | a nonexistent path as `remote`: exit 1, stderr `could not read the tags` |
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Task start: commit b40dfd2, 2026-12-10T18:30Z.

Referee Rounds: 1 (green). Joined work: TASK-51.3-referee af7d372 (code f310856, tests 1f45f33). Task check: node --test tests/guard-main.test.mjs 42/42; npm test 2099/2099.
<!-- SECTION:NOTES:END -->
