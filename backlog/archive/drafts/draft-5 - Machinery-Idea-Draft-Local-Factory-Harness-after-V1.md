---
id: DRAFT-5
title: 'Machinery Idea Draft: Local Factory Harness (after V1)'
status: Draft
assignee: []
created_date: '2026-12-05T22:10:58Z'
labels:
  - machinery
  - idea
  - after-v1
dependencies: []
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
**Absorbed, 9 December 2026:** this idea is now part of the JZ Factory design book, `docs/drafts/jz-factory-book/` (see its chapter 7). Read the book, not this draft, for the current design.

### Outcome
Build a local workflow harness that a fresh agent can use without the previous chat or a vendor-specific skill. Its brief should need only three things: the **Factory entities and conventions**, the **project and work ID**, and the **main CLI commands**. Everything else should be discoverable through help or returned with the current state. Claude Code, Codex, and a person use the same interface. The harness does not run agents or call a model. This is not a dependency for Media MCP V1.

### First slice
Pilot one real transition on one Media MCP Milestone: **Harden → Review**. The [Delivery spec](../../../jz-software-factory/phases/delivery.md#harden) puts Review after Harden and requires green tests and a green Proof Walk on the tidied code. The harness checks that the Milestone is in Harden and that the required results come from the configured evidence source and match the candidate commit. On success, record the transition and its evidence. On refusal, change nothing and say exactly what would unblock it. Start in `--dry-run` on a real Milestone before making the gate mandatory.

### CLI contract
- **Discover:** `factory --help` and `factory milestone --help` show verbs, useful examples, and where to find the entity definitions. Use Factory terms, not invented synonyms.
- **Read:** `factory milestone show <id> --json` returns the current Stage, candidate commit, evidence status, and next action with its responsible role. Help an agent resume, not just inspect a record.
- **Request:** `factory milestone advance <id> --to review --expect-commit <sha> --dry-run` runs the same checks as a write without changing state. Refuse a stale commit and tell the caller to refresh rather than silently advancing newer work.
- **Script:** Human-readable output by default; `--json` emits one documented, versioned result on stdout, including a stable error code on refusal. Diagnostics go to stderr. Use documented exit codes and never prompt in JSON mode. Test the interface, not just the internals. [CLI Guidelines](https://clig.dev/)

### Architecture and extension
Keep it one small TypeScript package with three clear parts: **CLI** parses and renders; **workflow core** owns Factory entities and named transition rules; **adapters** read Git and evidence and persist local state in SQLite. Keep rule checks deterministic and test them against explicit inputs. Record the state change and its audit entry together. Use the existing Factory docs for policy and name the rule each check implements. Show where to add a second rule and its tests without rewriting the CLI or database. No generic policy language, daemon, cloud sync, or backlog migration for this pilot. Decide what Backlog.md still owns before adding writes; never keep two editable copies of the same state.

### Acceptance checks
1. A fresh agent, given only the short brief, can find the right command, explain a refusal, and resume after restart.
2. The CLI accepts matching evidence and refuses missing evidence, the wrong Stage, or a stale commit without mutating state. An agent’s prose saying “tests passed” does not count as evidence.
3. A maintainer can add a second transition rule using the documented extension point, with focused tests and no change to the CLI contract.

**Boundary:** If the agent can edit the state store or forge its evidence, call this a guardrail, not hard enforcement. Keep merges under GitHub’s controls. Prove the local workflow before designing stronger isolation.
<!-- SECTION:DESCRIPTION:END -->
