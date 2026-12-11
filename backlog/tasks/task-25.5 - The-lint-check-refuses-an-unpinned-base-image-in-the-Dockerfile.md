---
id: TASK-25.5
title: The lint check refuses an unpinned base image in the Dockerfile
status: Done
assignee: []
created_date: '2026-12-10T23:08:56Z'
updated_date: '2026-12-11T00:00:56Z'
labels: []
dependencies: []
parent_task_id: TASK-25
type: feature
ordinal: 103000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Task 5 of Milestone 3 (TASK-25). Spec 4.2 'Deployment hardening', row 'Pinned base images'. Criterion L2. Files: shared/Dockerfile, shared/scripts/lint.mjs, a new pin-check module beside it, fixture Dockerfiles; tests: a new shared/tests/unit/dockerfile-pins.spec.ts. The base image is pinned by its multi-arch index digest. The image build itself is checked by the Release workflow's Build image job after the merge, not in this session.
Way: Contract First. Way Signals: 1 yes (the check's module is called by lint.mjs and by its tests); 2 no; 3 no; 4 yes; 5 no.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Every FROM in shared/Dockerfile that names an image names it by @sha256 digest, and the # syntax= line is gone. Proof: pnpm run lint
- [x] #2 The check fails on an image FROM without a digest (tag only, or none) and on any # syntax= line. Proof: shared/tests/unit/dockerfile-pins.spec.ts, one fixture each
- [x] #3 The check passes a FROM that names an earlier stage (FROM base AS build), with or without --platform. Proof: the same spec
- [x] #4 pnpm run lint fails when shared/Dockerfile breaks the rule, naming the line. Proof: the same spec runs the check on the real file and on a broken copy
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
# Task Contract: TASK-25.5, the lint check refuses an unpinned base image in the Dockerfile
Approved by the Team lead on 2026-12-10.

Spec: docs/specs/v1-shared-service/spec.md 4.2 "Deployment hardening", row "Pinned base images"; criterion L2 (section 6).
Earlier clauses cited: none. This Task touches no part an earlier Task's contract wrote.

## Files

| File | Who | Change |
|---|---|---|
| `shared/scripts/dockerfile-pins.ts` | Implementer | New. The pin check (C1 to C10). TypeScript, so the spec imports it with types; Node 26 runs it from `lint.mjs` by type stripping, so erasable syntax only (no `enum`, no parameter properties) |
| `shared/scripts/lint.mjs` | Implementer | Runs the check on `shared/Dockerfile` (C11) |
| `shared/Dockerfile` | Implementer | Pinned FROMs, no syntax line (C12) |
| `shared/tests/fixtures/dockerfiles/*.Dockerfile` | Tester | The four fixtures under "Fixtures", exact text. Written by the Tester with the spec, so the spec and its inputs land together; the Implementer does not write them |
| `shared/tests/unit/dockerfile-pins.spec.ts` | Tester | New spec |

## Interface (`shared/scripts/dockerfile-pins.ts`)

```ts
export type DockerfilePinCode = 'unpinned-image' | 'variable-image' | 'continued-from' | 'syntax-directive';

export interface DockerfilePinProblem {
  line: number;            // 1-based line number in the text
  code: DockerfilePinCode;
  message: string;         // dockerfilePinMessages[code], fixed text
}

export const dockerfilePinMessages: Readonly<Record<DockerfilePinCode, string>> = {
  'unpinned-image': 'FROM names an image without an @sha256 digest',
  'variable-image': 'FROM names its image through a variable, which cannot be pinned',
  'continued-from': 'FROM is split across lines with a continuation, which the check does not read',
  'syntax-directive': 'a # syntax= directive pulls a frontend image by tag',
};

export function checkDockerfilePins(text: string): DockerfilePinProblem[];
export function formatDockerfilePinProblem(file: string, problem: DockerfilePinProblem): string;
```

The spec imports `../../scripts/dockerfile-pins.ts`. The check takes text, not a path: it reads no file and throws for no string input.

## Clauses

**Reading the text**

- **C1. Lines.** The text is split on `\n`; a trailing `\r` on a line is ignored (CRLF text gives the same result as LF text). Line numbers are 1-based. Problems come back in ascending line order, at most one per line. Text with no problem gives `[]`; so does the empty string.
- **C2. Comments, blanks, continuations.** A line whose first non-whitespace character is `#` is a comment and never an instruction (`# FROM node` gives nothing); C8 is the one rule that reads comments. A blank line is not an instruction. A line that follows a non-comment line ending in `\` (after trailing whitespace is removed) is a continuation line, not an instruction; comment lines inside a continuation are skipped and do not end it. So the real file's `HEALTHCHECK ... \` / `  CMD [...]` is one instruction, and `  from x` after `RUN echo \` is not a FROM. The `# escape=` directive is not honoured: the continuation character is always `\`.
- **C3. What a FROM is.** An instruction line whose first whitespace-separated token is `FROM` in any case (`FROM`, `from`, `From`), after any leading whitespace. Tokens after `FROM` that start with `--` are flags (`--platform=linux/amd64`, `--platform=$BUILDPLATFORM`) and are skipped, whatever they hold. The first token after the flags is the image reference. If the token after it is `AS` in any case, the token after that is the stage name. Further tokens are ignored.

**Outcomes for a FROM** (the first matching clause of C4 to C7 wins, in this order)

- **C4. Continued FROM refused.** A FROM line that ends in `\` gives `continued-from` on the FROM's line; its reference is not classified further. An `AS` name on that line still counts as a stage for later FROMs.
- **C5. Variable refused.** A reference containing `$` (`${IMAGE}`, `$IMAGE`, `node:${TAG}`) gives `variable-image`, even when an `ARG` default is pinned. A `$` in a flag does not count (C3).
- **C6. Passes.** No problem when the reference:
  - (a) equals, case-insensitively, a stage name set by `AS` on an earlier FROM line of the same text (`FROM base AS build` after `FROM ...@sha256:... AS base`; `FROM BASE AS x` too), with or without `--platform=...`. A name set only on the same line or a later line is not a stage: `FROM build AS build` as the first FROM is an image reference and goes on to C7; or
  - (b) is `scratch` in any case; or
  - (c) ends in `@sha256:` followed by exactly 64 characters of `[0-9a-f]`. Both `name@sha256:<hex>` and `name:tag@sha256:<hex>` pass, with or without a registry host.
- **C7. Unpinned refused.** Any other reference gives `unpinned-image`: tag only (`node:26-bookworm-slim`), no tag (`node`), `@sha256:` with uppercase hex or with 63 or 65 hex characters, another algorithm (`@sha512:...`); also a FROM with no reference at all (`FROM` alone, or flags only).

**Syntax directive**

- **C8. Syntax line refused, anywhere.** A comment line matching, case-insensitively, `#`, optional whitespace, `syntax`, optional whitespace, `=` (so `# syntax=docker/dockerfile:1`, `#syntax = x`, `# SYNTAX=x`) gives `syntax-directive` on its line, wherever it sits: first line, after other comments, or after instructions (where Docker would treat it as a plain comment; the check is stricter on purpose). `` # escape=` `` and `# check=...` are not syntax lines and give nothing.

**Formatting**

- **C9. Format.** `formatDockerfilePinProblem(file, problem)` returns exactly `` `${file}:${problem.line} ${problem.message}` ``, for example `Dockerfile:2 FROM names an image without an @sha256 digest`.
- **C10. Messages.** Every problem's `message` is `dockerfilePinMessages[problem.code]`; the messages are the fixed strings above and hold no text from the Dockerfile.

**Lint and the real file**

- **C11. lint.mjs.** `scripts/lint.mjs` reads `Dockerfile` in the package root (`path.join(cwd, 'Dockerfile')`, UTF-8), calls `checkDockerfilePins`, and pushes `formatDockerfilePinProblem('Dockerfile', problem)` for each problem into its existing `problems` list, before the oxlint run. Any problem makes it print `Lint failed with N problem(s):` and the lines `  Dockerfile:<line> <message>`, and exit 1, as for its other problems. With none, its output and exit are unchanged. An unreadable Dockerfile makes lint exit non-zero (the thrown error is enough). The new `.ts` file in `scripts/` is counted by the existing coverage count without change. Not unit-tested: shown by `pnpm run lint` passing on the real file, and, for the line it names, by C9 with C12's broken copies.
- **C12. The real Dockerfile.** `shared/Dockerfile` has no `# syntax=` line, and its two image FROMs read exactly:
  - `FROM node:26-bookworm-slim@sha256:4a5807762790d6e489c993634938788d597859e636be4c5219f4f3690119ba2f AS base`
  - `FROM node:26-bookworm-slim@sha256:4a5807762790d6e489c993634938788d597859e636be4c5219f4f3690119ba2f AS runtime`

  The tag is kept for readability; Docker resolves by the digest. The stage FROMs (`FROM base AS build`, `FROM base AS deps`) are unchanged, and nothing else in the file changes. `checkDockerfilePins` on the real file's text (read from `shared/Dockerfile` by the spec) gives `[]`. Broken copies built in the spec from that text each give exactly one problem, naming the right line: (i) the `@sha256:<hex>` removed from the `AS runtime` FROM gives `unpinned-image` on that FROM's line; (ii) `# syntax=docker/dockerfile:1\n` prepended gives `syntax-directive` on line 1. The spec finds line numbers by searching the text, not by hard-coding them.

## Fixtures (`shared/tests/fixtures/dockerfiles/`, exact text, LF, trailing newline)

`unpinned-tag.Dockerfile` gives one problem, line 2, `unpinned-image`:
```
# A tag moves; this must be refused.
FROM node:26-bookworm-slim AS base
RUN echo ok
```

`unpinned-no-tag.Dockerfile` gives one problem, line 1, `unpinned-image`:
```
FROM node
RUN echo ok
```

`syntax-line.Dockerfile` gives one problem, line 1, `syntax-directive`:
```
# syntax=docker/dockerfile:1
FROM node@sha256:4a5807762790d6e489c993634938788d597859e636be4c5219f4f3690119ba2f AS base
RUN echo ok
```

`stage-names.Dockerfile` gives `[]`:
```
FROM node:26-bookworm-slim@sha256:4a5807762790d6e489c993634938788d597859e636be4c5219f4f3690119ba2f AS base
RUN echo ok

FROM base AS build
RUN echo build

FROM --platform=$BUILDPLATFORM base AS deps
RUN echo deps

FROM --platform=linux/amd64 base AS runtime
CMD ["node"]
```

The other cases (C1 CRLF and empty text; C2 comment, continuation and `escape`; C3 case and leading whitespace; C4; C5; C6 (a) later-or-same-line name, (b) and (c) name-only digest; C7 digest variants and bare `FROM`; C8 variants and placement) are inline strings in the spec, one case for each outcome, not fixtures.

## Known risks (not provable in this Task)

- The Dockerfile keeps `RUN --mount=type=cache,...` without the syntax line. Current Docker's built-in BuildKit frontend supports it, but only the Release workflow's Build image job, after the merge, shows it builds. No docker build here.
- oxlint's type-aware pass reads `scripts/dockerfile-pins.ts`, which `tsconfig.json` does not include (the spec's import brings it into `pnpm run typecheck`). If tsgolint refuses a `.ts` outside the project, the Implementer stops and reports rather than editing `tsconfig.json`, which is outside the Task's files.

## Criteria to clauses

| Criterion | Clauses |
|---|---|
| #1 Real Dockerfile pinned, no syntax line; `pnpm run lint` | C12, C11 |
| #2 Fails on a tag-only and a no-tag image FROM, and on any `# syntax=` line; one fixture each | C7, C8 (fixtures `unpinned-tag`, `unpinned-no-tag`, `syntax-line`), with C1, C3, C10; C4, C5 as the stricter refusals |
| #3 Passes an earlier-stage FROM, with or without `--platform` | C6 (a) with C3 (fixture `stage-names`); C6 (b), (c) |
| #4 Lint fails on a broken Dockerfile, naming the line | C12 (real file and broken copies), C9, C11, C2 |
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Task start: commit 5c8cbae51689180a65fc73a7b1c61052cb23e987, 2026-12-10T23:51Z (UTC).

Referee Rounds: 1 (green, joined at ed6351b). Tests shown failing at 5c8cbae: the spec file on the missing module (73 tests); a stub that refuses nothing failed 68 of 73. The image build is checked by the Release workflow's Build image job after the merge (risk: RUN --mount without the syntax line).
<!-- SECTION:NOTES:END -->
