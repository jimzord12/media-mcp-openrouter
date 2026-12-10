---
id: TASK-51.1
title: >-
  A committed link check reports every broken relative link and heading anchor
  in the repository's Markdown
status: In Progress
assignee: []
created_date: '2026-12-09T21:37:06Z'
updated_date: '2026-12-10T18:25:50Z'
labels: []
dependencies: []
parent_task_id: TASK-51
ordinal: 80000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Order TASK-37. Files: scripts/check-links.mjs, tests/check-links.test.mjs (and fixtures). Task Way: Contract First. Way Signals: 1 yes, a command-line interface CI and the Team lead call; 2 no; 3 yes, what a caller sees when a link is broken; 4 yes; 5 no.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 node scripts/check-links.mjs exits 0 when every relative link in the Markdown files it checks resolves to an existing file and, for a .md target, to a heading anchor by GitHub's slug rules (duplicate headings take -1, -2). Proof: tests/check-links.test.mjs on fixtures
- [ ] #2 It exits 1 and prints each broken link as <file>:<line>: <target> with whether the file or the anchor is missing. Proof: tests/check-links.test.mjs
- [ ] #3 It ignores links with a scheme (https:, mailto:), links inside fenced code blocks and inline code spans, and decodes percent-encoded paths. Proof: tests/check-links.test.mjs
- [ ] #4 It checks the Markdown files Git tracks in the repository, by default from the repository root. Proof: tests/check-links.test.mjs on a temporary Git repository
- [ ] #5 Run on this repository at the Milestone's last commit it exits 0. Proof: node scripts/check-links.mjs at the root
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Task Contract, approved by the Team lead (four clauses made exact after Blind Test Writing, in the readings the tests took):

Files: `scripts/check-links.mjs`, `tests/check-links.test.mjs` (fixtures made by the tests in `mkdtemp` directories, removed afterwards). Shape of `scripts/sync-agents.mjs`: ESM, exports its functions, runs as a CLI only when invoked directly. No new dependency.

## Interface

- **E1** `export function findLinks(text: string): Array<{ line: number, target: string }>`: every link of C1 to C4 in one Markdown text, in document order; `line` is 1-based; `target` is as written (no angle brackets, no title, not decoded). Skipped targets (C3) are not returned.
- **E2** `export function headingSlugs(text: string): string[]`: the anchor of each heading (C8, C9), in document order, duplicates already suffixed.
- **E3** `export async function listMarkdownFiles(root: string): Promise<string[]>`: C10. Paths relative to `root`, `/`-separated, in `git ls-files` order.
- **E4** `export async function checkLinks(root: string): Promise<{ files: number, links: number, broken: Array<{ file: string, line: number, target: string, reason: 'missing file' | 'missing anchor' }> }>`: `files` is the number of files read, `links` the number of links checked, `broken` in file order then line order. `file` is relative to `root`, `/`-separated. Throws `Error` on C10's Git failure.
- **E5** CLI: `node scripts/check-links.mjs [root]`. `root` defaults to the script's `..` (the repository root). A relative `root` resolves from the current directory.

## Clauses

- **C1 Links.** An inline link `[text](target)` or image `![alt](target)` on one line. `text` may hold balanced `[...]`; `\[` is not a link opener. The target ends at the first whitespace (what follows, such as a `"title"`, is ignored) or at the `)` that balances the opening `(`. `[x](<a b.md>)` has target `a b.md`. Several links on a line are each found. Reference-style links (`[x][ref]`, `[ref]: target`), HTML `href`s and autolinks are not checked (the repository has none today).
- **C2 Code.** Nothing inside a fenced code block is a link or a heading. A fence opens on a line whose first non-blank characters are three or more `` ` `` or `~` (any indentation, so fences in list items count) and closes on a line holding only the same character, at least as many times, and optional whitespace. An unclosed fence runs to the end of the file. Within a line, an inline code span (a run of n backticks up to the next run of exactly n backticks) holds no link; an unmatched run is literal text. A leading YAML front-matter block (line 1 is `---`, up to the next `---` line) is neither links nor headings.
- **C3 Skipped targets.** A target with a scheme (`^[A-Za-z][A-Za-z0-9+.-]*:`, so `https:`, `http:`, `mailto:`, `ftp:`), an empty target, and a bare `#` are skipped and not counted in `links`.
- **C4 Decoding.** Path and anchor are split at the first `#` and each is percent-decoded (`decodeURIComponent`) before use; `a%20b.md` finds `a b.md`. A malformed escape leaves that part as written. A `?query` is not supported (none in the repository). An anchor that keeps a malformed escape matches no slug, so it is `missing anchor`, reported as written.
- **C5 Files.** A path resolves from the linking file's directory, or from `root` when it starts with `/`. It resolves when a file or directory exists there on disk (`[x](../dir/)` is fine when `dir` exists). A path that does not exist, or that leaves `root`, is `missing file`.
- **C6 Anchors.** When the path part is empty (`#a`), the anchor is checked against the linking file's own `headingSlugs`. When the path ends in `.md` and is a file, the anchor is checked against that file's `headingSlugs`. Match is exact (case-sensitive, after C4). No match is `missing anchor`. An anchor on any other target (a directory, a `.ts`, an image) is not checked.
- **C7 Counts and paths.** `links` is the total of what `findLinks` returns over the files read; each link is judged once, by C5 then C6 (a missing file is never also reported as a missing anchor). Every reported path uses `/`, on every platform.
- **C8 Headings.** ATX only: a line of 0 to 3 spaces, 1 to 6 `#`, then whitespace or end of line, outside C2's fences and front matter. The text is the rest, with a closing run of `#` (preceded by whitespace) removed, then trimmed: `## Closed ##` has the text `Closed`. Setext headings and `<a id>`/`<a name>` anchors are not anchors (grep found no `<a id|name>` in tracked Markdown; the only `---` under text lines are front-matter ends).
- **C9 Slugs (GitHub).** From the raw heading text: lower-case it; remove every character that is not a letter, mark or digit (`\p{L}\p{M}\p{N}`), a space, `-` or `_`; replace each space with `-` (no collapsing: `A — B` gives `a--b`). The first heading with slug `s` gets `s`, later ones `s-1`, `s-2`, in order. Inline Markdown is not rendered first, so `` `code` `` and `**b**` lose only their marks.
- **C10 Which files.** The files `git -C <root> ls-files -z -- '*.md'` lists (tracked `.md` files at any depth under `root`; names with spaces work). `listMarkdownFiles` returns every path Git lists; `checkLinks` skips a tracked file missing from the working tree and does not count it. Untracked Markdown is not checked, but a link may point at any file on disk.
- **C11 Success.** No broken links: stdout is one line, `check-links: <files> files, <links> links, all resolve`, exit 0.
- **C12 Failure.** Any broken link: stdout has one line per broken link, `<file>:<line>: <target> (missing file)` or `<file>:<line>: <target> (missing anchor)`, `<target>` as written, in E4's order, then `check-links: <n> broken links of <links> in <files> files`; exit 1.
- **C13 Errors.** `root` not a Git repository, `git` missing, or a Git failure: nothing on stdout, stderr `check-links: cannot list the Markdown files in <root>: <first line of Git's message>`, exit 2. A file that exists but cannot be read (for example a tracked path that is now a directory): stderr `check-links: cannot read <file>: <message>`, `<file>` relative to `root`, exit 2. More than one argument, or one starting with `-`: stderr `usage: node scripts/check-links.mjs [root]`, exit 2. Exit 2 lets CI tell "broken links" from "the check did not run".

## Criteria to clauses

| Criterion | Clauses | Proof |
|---|---|---|
| #1 exit 0, files and GitHub anchors, `-1` `-2` | C1, C5, C6, C8, C9, C11, E2, E4 | fixtures in `tests/check-links.test.mjs` |
| #2 exit 1, `<file>:<line>: <target>`, file or anchor missing | C5, C6, C7, C12 | same |
| #3 schemes, fences, code spans, percent-decoding | C2, C3, C4, E1 | same |
| #4 tracked Markdown, default root | C10, C13, E3, E5 | a temporary Git repository; one tracked and one untracked file |
| #5 exits 0 on this repository | C11 | `node scripts/check-links.mjs` at the root (Team lead's probe: 0 broken in 389 files) |
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Task start: commit 21f9f75, 2026-12-09T21:38Z.

Referee Rounds: 1 (green). Joined work: TASK-51.1-referee d1193c6 (code 35500e3, tests 190880c). Task check: node --test tests/check-links.test.mjs 30/30; npm test 2047/2047; node scripts/check-links.mjs: 394 files, 871 links, all resolve.
<!-- SECTION:NOTES:END -->
