---
name: agent-docs-review
description: Reviews changes to a project's agent-facing documentation - AGENTS.md and CLAUDE.md files, rules files, skills and their references, sub-agent definitions, protocols, playbooks, glossaries, code maps written for agents, prompts and briefs - with a fresh reviewer that has no memory of how the change was made. Checks that feedback was captured as a principle, in the file that owns the behaviour, without duplication or contradiction, timeless where the file is timeless, discoverable at the moment an agent needs it, and actionable by an agent that never saw the conversation. Runs as a loop of review rounds with a different lead lens each round until the verdict is APPROVED. Use after writing or changing agent context, before calling that change done, or when asked to review, audit or tidy agent instructions, skills or sub-agent definitions.
---

# Agent docs review

Agent context is a maintained system, not an append-only pile of prompts. A rule added in the
wrong file is worse than no rule: the next agent finds two files that disagree and picks one at
random. This skill catches that before it ships, by having a reviewer with no memory of the
change read it the way the next agent will.

## What counts as agent context

Anything an agent reads to decide how to act: root and nested `AGENTS.md` / `CLAUDE.md`, rules
files, skills (`SKILL.md` and everything it routes to), sub-agent definitions, protocols and
playbooks, glossaries, maps of the code written for agents, and prompts or briefs handed to
agents. Product code is out of scope; the reviewer opens it only to verify a term, path or
identifier the text claims.

## When to run it

| Change | Review |
|---|---|
| Changes what an agent will do, adds or moves a rule, touches more than one file, adds a file | The loop, to APPROVED |
| A new skill, a new protocol, or a rewrite of many files | The loop, plus a planned second round with a new question (`references/loop.md`) |
| A typo, formatting, a fixed link, one value with no rule attached | None |

Length is not an exemption: a one-line rule in the wrong file does the same damage as a page.

## Roles

| Role | Who | Does |
|---|---|---|
| Author | The agent (or person) that made the change | Runs the author checklist, briefs each reviewer, fixes findings, records a disposition for each, decides when the loop ends |
| Reviewer | A fresh sub-agent each round, with no context from the authoring session | Reads, reports findings and a verdict. Never edits, never commits, never spawns agents |

The reviewer is fresh because the author has been staring at the feedback and can no longer see
the system it landed in. Earlier reports are handed on so round three does not rediscover
round one.

## The flow

1. **Author checklist** - the cold walk and the ownership search, before round one
   (`references/author-checklist.md`). Most findings a reviewer would make are cheaper to find
   here.
2. **Brief round N** - spawn the `agent-docs-reviewer` agent with the inputs below (*Spawning the
   reviewer*).
3. **Fix** every Blocking and Material finding; decide Minor and Note on merit and write the
   disposition down.
4. **Repeat** with a new reviewer and the next round's lead lenses until the verdict is APPROVED,
   or the round limit is reached (`references/loop.md`). Fixes taken after an approval get a
   short round (`references/loop.md`, "When to stop").
5. **Report** the loop as one table: round, lead lenses, verdict, what was fixed or declined.

## What the reviewer is given

- The intent: the feedback or behaviour the change is meant to produce, in the requester's own
  words where they exist, with the example that triggered it.
- The change: a file holding the diff, with the list of touched paths and the project root. The
  reviewer has no shell, so it cannot produce the diff itself. Commit the change, run
  `git fetch`, then save `git diff origin/<default branch>...HEAD` (`origin/main` in most
  projects) with no path filter to a file outside the repository, so no edit is left out and
  nothing unrelated comes in.
- For a short round (`references/loop.md`, "When to stop"), that it is one, with the diff of the
  fixes only.
- The round number and the two lead lenses for the round.
- Every earlier round's report with the author's disposition of each finding.
- Decisions already settled that the review may not reopen.

## Spawning the reviewer

The reviewer is a project agent profile, `agent-docs-reviewer`, written once for Claude Code and
generated for Codex:

| Tool | Profile | Spawn it |
|---|---|---|
| Claude Code | `.claude/agents/agent-docs-reviewer.md` | The Agent tool with `subagent_type: agent-docs-reviewer` |
| Codex | `.codex/agents/agent-docs-reviewer.toml`, generated from the Claude profile | Ask for it by name: "Have agent-docs-reviewer review round N with this brief: ..." |

Both start with no memory of the authoring session; the brief is all they know. The Codex
profile runs inside the parent session's sandbox, so its read-only rule is held by its
instructions, not by the tool. Where the tool has not loaded the profile (a Codex session in a
project it does not trust, or a session started before the profile was added), spawn a general sub-agent and pass
the body of `.claude/agents/agent-docs-reviewer.md` as its brief.

## Review against the project's own rules first

The reviewer starts by discovering the project's own authority, not by applying this skill's
defaults: the root instruction files, any layout or documentation rules, a glossary or
vocabulary file, the router tables that say which file to read before which task, and how the
project separates dated records from standing rules. The project's rules win where they exist;
the defaults in `references/lenses.md` apply where it is silent. How to discover them is in the
reviewer's brief and in `references/lenses.md` under *Discovery*.

## Routing

| You are about to | Read |
|---|---|
| Prepare a change for its first review | `references/author-checklist.md` |
| Review, or brief a reviewer on what to check | `references/lenses.md` |
| Plan rounds, pick lead lenses, decide whether to stop | `references/loop.md` |
| Write or read a review report | `references/report-format.md` |
| Install the skill or the reviewer in another project | `README.md` |

## Boundaries

- The reviewer reports; the author decides and edits. A reviewer that rewrites the text has
  become a second author with less context.
- Approval means the change fits the existing system. The requested sentence in the wrong file,
  or beside a rule it now half-duplicates, is FINDINGS, not a near miss.
- Settled decisions are reviewed against, not re-argued; an opinion about them is a Note.
