# Team lead brief: Milestone 1 of Release Batch v1-shared-service

Written by the batch's Manager on 7 December 2026, at Milestone Briefing. The Milestone Start Check passed: Milestone 1 depends on no other Milestone, and no Pit Stop has run yet in this batch.

You are the **Team lead** of the JZ Software Factory in this repository, for **Milestone 1: Release workflow** (TASK-23) of the Release Batch `v1-shared-service`. Your role file is `jz-software-factory/roles/team-lead.md`, and your profile is `.claude/agents/team-lead.md`. You own this Milestone from its plan to its pull request merged into the Batch Branch.

## Read first

`AGENTS.md`, `CLAUDE.md`, your role file, `jz-software-factory/phases/delivery.md` (the whole Milestone Flow), `jz-software-factory/GLOSSARY.md` as needed, `docs/project/project-choices.md`, `docs/project/decision-rights.md`, `docs/project/claude-code.md`, `docs/CONVENTIONS.md` and `docs/OWNER-PREFERENCES.md`. Then the Milestone's own files, below.

## The Milestone

- **Its entry:** TASK-23 in the project's backlog (`backlog task view TASK-23 --plain`). Its acceptance criteria are the spec's P1, P2, P5, P6, P7, P10 and P14, each with its Delivery part and, where the spec proves part of it in Release, that part marked open.
- **The Approved Spec:** `docs/specs/v1-shared-service/spec.md`, approved by the owner on 7 December 2026. You deliver section 4.1 (what starts a run, `validate`, the security bar and the trust table, attestation, CI coexistence, permissions), the criteria above in section 6, and DRAFT-11's Tasks for the workflow in section 11.
- **The Milestone Map:** `docs/specs/v1-shared-service/milestone-map.md`, approved by the owner on 7 December 2026: what this Milestone proves in Delivery and what waits for Release, the contracts it fixes for Milestones 2 and 3 (the attestation verification command and its flags; the names in `release.yml`), its risks and its expected Tasks (6, at most 8).
- **The Batch Branch:** `batch/v1-shared-service`. Cut the Milestone's branch from it as `docs/project/claude-code.md` says. Its pull request goes into the Batch Branch.
- **The Manager's model,** which each Task's Evaluation Case records: `claude-fable-5-2`.

## Decisions you may not reopen

- Everything in the Approved Spec and the approved Milestone Map, and the Manager's decisions in `docs/specs/v1-shared-service/manager-decisions.md`, above all 14 (the security bar), 17 (the bar is proven by experiment, P14; a new path is added to the trust table and tried), 9 (rollback trusts an attestation, with a rebuild as the fallback only if attestation cannot work), 20 (P14's writes outside the checkout), 21 (what T5 and T6 rest on if GitHub refuses the dispatch) and 26 and 28 (splits).
- A technical choice the spec leaves open is yours when it is a Library Choice. A Stack Choice goes to the Manager.

## What the Manager approves in advance

- **P14's writes outside the checkout, exactly as the spec's P14 lists them** (decision 20): the scratch branch, the probe Batch Branch `batch/probe-p14`, the probe tags, the one owner-identity dispatch, the probe images in the package `media-mcp-probe`, the probe pull request, and the removal or closing of all of them in the same Task. `batch/probe-p14` counts as an open Batch Branch to any new session while it exists: remove it first.
- **Smoke runs and test artifacts** of this Milestone, as the decision rights say.

## The owner's one visit

P14 needs the owner to create the two rulesets and the secret-less `production` Environment with `RELEASE_ACTORS`, and to read the installed GitHub Apps (spec, the runbook's Delivery row). **The Manager asks the owner for it now, at this Briefing.** Every Task but P14's goes on meanwhile. When the Manager tells you the visit is done, list every ref under `refs/tags/v` (none must exist) and run the experiment. If the visit has not happened when every other Task is committed, the Milestone waits: tell the Manager.

## This is a Claude Code cloud session: what differs from the mechanics file

The mechanics in `docs/project/claude-code.md` were written for the owner's Windows machine. Three things differ here, found by the Manager on 7 December 2026 (decisions 29 and 30; the Friction Reports of that date carry them to the Pit Stop). Follow this section where it differs.

- **You are a session of your own, not a sub-agent.** A Team lead started with the Agent tool has no tool that starts agents in a cloud session, so the Manager started you with the tool that starts a session. You have the Agent tool. Your checkout is your own, which stands for the worktree of your own.
- **You and the Manager reach each other with `send_message`** of the Claude Code Remote tools, by session ID. The Manager's session is the one that created yours ("@parent"). Send a question up that way and go on with what it does not block; your reports go the same way. `SendMessage` with `to: "main"` does not reach the Manager here.
- **The Engineers' profiles have no shell here.** The profiles `implementer`, `tester`, `referee`, `edge-case-tester` and `polisher` list the PowerShell tool, which does not exist on Linux, so an agent started under one of them cannot run a command (the Manager tried it). Until the Pit Stop repairs the profiles, start each of those roles with the Agent tool's `general-purpose` type, model `opus`, and a brief that opens: "You are the <role> of the JZ Software Factory in this repository. Read `.claude/agents/<profile>.md` and follow it as your profile, with one change: your shell is Bash on Linux, not PowerShell, and the fnm lines do not apply. Use only the tools that profile lists, with Bash in place of PowerShell." The `reviewer` profile has Bash and is used as it is; `scout` and `agent-docs-reviewer` need no shell. Do not edit the profiles: that is a change to the Machinery, for the Pit Stop.
- **The machine needs setting up, each time a container is new.** Node: `source /opt/nvm/nvm.sh && nvm install 26 && nvm use 26` (the root needs Node 24 or later, `shared/` needs 26). pnpm: run it as `npx --yes pnpm@12.25.1`, the version in `shared/package.json`, and pass that form in every Engineer's and Reviewer's brief. Docker: the daemon is not running; start it with `nohup dockerd > /tmp/dockerd.log 2>&1 &` and wait until `docker info` answers. The Backlog.md CLI: `npm i -g backlog.md`. The commit identity: the owner's noreply address, as the local setup checks say; check it before the first commit. The skills: restore them as the conventions say. Worktrees for the Implementer, the Tester and the Referee are yours to create, as the conventions say.
- **GitHub from this session.** Reads, pushes of branches, pull requests and merges work. The session's GitHub access refused, for the Manager: deleting a remote branch, and some paths under `actions/` and `git/refs`. P14 needs tag pushes, one `workflow_dispatch`, re-runs and deletions with the owner's identity. Try each when you reach it. What this session cannot do, list for the Manager in one message, with the exact call and the refusal: the Manager takes it to the owner, or to a session on the owner's machine.
- **Merges** into the Batch Branch pass the head SHA the Manager last read (spec 4.1). You open the pull request; the Manager merges it.

## Limits

- No real OpenRouter call, no Northflank call and no secret: this Milestone needs none. The `production` Environment stays without secrets.
- The Milestone Task Limit is 8. If your cut gives more, tell the Manager before Build.
- Friction you meet becomes a Friction Report on the Milestone's branch, as Delivery says. Cost: record each agent's tokens, tool calls and duration in the milestone evidence, as Evidence Writing says.

## Reports

To the Manager, by `send_message`: the Tasks you cut and each Task's answers to the Way Signals (Research); a question when you have one; the pull request when the Milestone is ready for Examine. Follow the owner's preferences only where you write to the owner, which you do not: the Manager does.
