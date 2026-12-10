---
chapter: 4
title: Running agents
status: agreed
decisions: [D4, D27, D34, D37, D40, D44, D49, D50, D51, D54, D56]
updated: 2026-12-10
---

# 4. Running agents

> 🏭 **Factory Floor**: how the factory builds and maintains projects.

## The problem

Agents must be visible, swappable and restartable. Agents hidden inside other agents (sub-agents) cannot be seen by Herdr, cannot run on a different engine from their parent, and vanish from any live view.

## How it works

**Roles and who starts whom.**

- `jzf init` starts the **Interviewer** for Discovery.
- When the owner approves the Product Brief (`jzf brief approve`, or Needs you; [chapter 8](08-lifecycle.md#brief-approval)), HQ starts the **Architect** for Planning and the **Manager** of the first **Release Batch** together. That Manager examines and approves the spec and the map, then runs the batch. No batch exists until Planning's Slicing cuts them, so it works on `plan` in the Tab `manager-1`, and from Plan Merge on in the Tab named for its batch, on `batch/<name>`.
- Each later Release Batch gets its own Manager, started by `jzf next`, which the Release's last Step runs. It refuses while another batch still has Steps open (the calling batch's own Next Batch Step does not count).
- Version 1 has no Feedback Phase, so new work enters a running project only as an owner fix request (D56).
- The Interviewer and the Architect start their own Reviewers.
- The Manager starts a **Team lead** for each Milestone, and runs the Release itself (D44).
- Each Team lead starts its **Engineers** (Implementer, Tester, Referee, Edge-case Tester) for each Task, and its Reviewers.

**Every agent is a Herdr pane inside a container** (D4, D27), never a sub-agent. The container is the physical boundary; inside it, Herdr's layout mirrors the factory, in two kinds of container (D44):

```
🧠 Control container "<project>-control"   (created by jzf init; one per project)
   The roles that read, plan and judge, and never run product code.
   Herdr: Tab "discovery" → Interviewer │ Reviewer
          Tab "planning"  → Architect │ Reviewer
          Tab "<batch>"   → that batch's Manager (who also runs the Release;
                            "manager-1" until Planning names the first batch)

🔨 Work container "<project>-m<id>"         (one per Milestone, created on the Manager's request)
   The roles that install packages and run the product's code and tests.
   Herdr: Tab "M1 <name>" → Team lead │ Implementer │ Tester │ Referee …
                            (Tasks run one after another, in one worktree)
```

**One active project at a time (D51).** Version 1 runs one project at a time, so at most two worker containers are alive on the Pi (beside the Git keeper): that project's control container and one work container. `jzf init` refuses while another project is active, and says which one; pausing it does not free it, abandoning it does (`jzf abandon`, [chapter 12](12-states.md)).

Each container has its own Herdr server, its own clone of the repository, its own `/exchange` mailbox and its own login slot. Agents in one container share files, processes and credentials: they are one trust domain, so no deploy secret ever enters a container.

**How an agent is started.** Every start goes through HQ (D27). The Manager, in the control container, runs `jzf start milestone M1`; HQ checks the rules, creates M1's work container from the pinned image, and starts the Team lead in it. The Team lead runs `jzf start engineer implementer --task 3`; HQ runs `herdr agent start` in that same container, so it counts every agent. The Team lead waits with `jzf wait` and reads the Engineer's report from a file the Engineer writes, not from the pane's text. The owner attaches to any container's Herdr with `docker exec -it <container> herdr`, for an interview or in an emergency.

**Logins: two slots for the whole Pi (D37, D44, D49, D51).** Containers never share one writable login. The owner logs Claude Code in once into each of two **login slots** (persistent volumes) at Pi setup, not at each `jzf init`. Each slot is tied for good to one kind of container: one serves only the control container, the other only work containers. HQ never mounts one slot into two live containers; admission counts free slots. Whether this holds up unattended is spike S1, which also tests the fallback side by side (D54):

- **The headless token.** `claude setup-token` makes a long-lived token meant for unattended use. Both containers read the same token, and nothing refreshes, so nothing races.
- **Where it lives.** In Doppler's `factory` project. At start, HQ writes it to a RAM-only disk (tmpfs) on the host and passes it to the container, like the Git keeper's GitHub tokens; it is never written to the card or a slot, and after a reboot HQ fetches it again before restoring any role.
- **If stolen.** It works until revoked, so the card-loss runbook revokes it (spike S19).
- **Which is the default.** If both pass S1, the owner chooses with the evidence.

**A slot holds the login and nothing else (D49).** Claude Code keeps more than the login in its config folder: settings whose hooks run shell commands, instructions loaded into every session, agents, commands, plugins and transcripts. A slot that carried them would let a package installed in one Milestone plant a hook that runs later in the control container, or read earlier transcripts. So:

- Each container's Claude Code config folder (`CLAUDE_CONFIG_DIR`) is a fresh folder in that container's workspace; only the credential file comes from the slot.
- Before each mount, HQ deletes everything in the slot except the credential file, checking each entry without following links and refusing any link.
- Transcripts stay in the container's workspace, deleted with it; HQ reads each Step's usage there ([chapter 6](06-reporting-and-enforcement.md)).
- The permission mode and the Stop hook (chapter 6) sit in root-owned managed settings in the worker image, which no agent can edit.
- How the owner revokes a stolen login, and how fast that takes effect, is spike S19; the answer goes into the card-loss runbook ([chapter 20](20-pi-infrastructure.md)).

**Unattended start.** Agents run without permission prompts: inside a container, the container is the boundary, not the prompt ([chapter 20](20-pi-infrastructure.md)). The image pre-seeds Claude Code's first-run state (onboarding done, the workspace trusted, the permission mode acknowledged), so a fresh container starts with no dialog for the watchdog to type into. The exact settings, their paths and the first-run state are verified in spike S13 before slice 0 relies on them.

**Lifecycle.** Nothing stays up longer than it is needed, on a Pi with 8 GB:

| What | Stopped or removed when |
|---|---|
| An Engineer's agent | One pane per Task: stopped after its last Step for that Task (an Implementer has several), or by the Team lead's `jzf stop` |
| A Milestone's container | Stopped after Merge and Cleanup; its workspace deleted once Records are pushed, after a short retention |
| The control container (`<project>-control`) | Stays while the project has an open Phase; stopped when the project is finished (Next Batch finds no planned batch, [chapter 16](16-other-phases-flow.md#when-the-project-is-finished)), or when the owner abandons it (D50) |
| The Interviewer | After the Setup List Step; Setup Verify is HQ's ([chapter 8](08-lifecycle.md)) |
| Stopped containers and unused images | Removed by HQ on its own, so they do not fill the card |

Each start and stop is a runtime event.

**Caps (D40).** Static, not dynamic: version 1 runs one Release Batch, one Milestone at a time and one or two Engineers (about four to five agents in all); more only after measuring. Before a start, HQ checks the cap, a free login slot, free disk, and that the memory limits and the firewall are in force (below); when any is short it **refuses**, with the reason, rather than queueing.

**Memory.** Each container has hard limits on memory, CPU and processes, sized to version 1's real load of one control and one work container, with a reserve for HQ, Docker and the Git keeper:

- The control container about 1.5 to 2 GiB; the work container about 4 GiB. These are starting points; spike S15 measures a standing Team lead over 8 hours and one Contract First Task's tools, and sets the numbers before slice 3.
- One heavy command at a time per container (an install, a typecheck, a test run, a dev server), through a lock in the template's scripts.
- The template caps tool memory: Vitest with at most 2 workers, the TypeScript compiler with a heap limit.
- Tool commands raise their own out-of-memory score to the maximum, which any process may do, so the kernel kills the test run, not the agent.
- Raspberry Pi OS may ship with the kernel's memory controller off, in which case Docker drops the limits with only a warning. The runbook checks it, spike S17 proves a container over its limit is killed, and HQ refuses every start until that check passes.

**Engines are configured, not assigned (D40).** A flat file in `.factory/` gives each role its model and effort, with a default. In version 1 every role runs Claude Code (D34):

```yaml
# .factory/engines.yaml (version 1)
default:     { model: opus, effort: medium }
interviewer: { effort: high }
architect:   { effort: high }
reviewer:    { effort: high }
```

`jzf doctor` checks that Claude Code is installed and each model name is valid. Resolving from a default to a Phase, a Stage and a role override, and a second engine, wait on the Later list.

**Still to prove** on the real machine, in [chapter 21](21-spikes.md): S1 (logins), S13 (first start), S15 and S17 (memory), S19 (revoking a login).

## Why this and not something else

- **Panes, not sub-agents.** Panes are visible to Herdr and HQ, can run any engine, and survive a client disconnect. Sub-agents were simpler to start, but are invisible and tied to their parent's engine. Engineers were first planned as sub-agents, then moved to panes on 8 December 2026 because a reliable live view matters most.
- **A control container per project and a work container per Milestone (D27, narrowed by D44).** The first version of this chapter had one Herdr server on the host with a Workspace per Release Batch and a Tab per Milestone, and agents starting agents themselves. The layout survives inside the containers, so the owner still knows where to look; the boundary moved to Docker so that unattended agents cannot reach the Pi, other projects or each other's Milestones, and HQ can hold the caps.
- **An engines file resolved by Phase, Stage and role, with dynamic admission by memory pressure and temperature** (9 December 2026, cut the same day in design review 3, D40): built for several engines and loads that one Claude engine and one Milestone at a time never reach.
- **No per-Step engine config.** Dozens of entries would sprawl, and mixing engines inside a Stage makes before-and-after comparisons noisy.
- **Configuration file for engines.** An earlier preference (4 December 2026) was "instructions, not config files". For engines, the owner chose a config file: it is data that changes per project and per experiment.

## Example

M2 is ready, but M1's container is still up and the cap is one Milestone at a time. `jzf start milestone M2` is refused with "cap: 1 Milestone running". The Manager waits for M1's Merge and Cleanup and asks again. After version 1, the engines file may let the Tester run on Codex while the Implementer runs on Claude Code, so the code and its blind tests do not share a blind spot.

## For visuals

- The container, Tab and Pane tree as nested boxes, panes lighting up as agents work.
- A dial per role showing model and effort.
