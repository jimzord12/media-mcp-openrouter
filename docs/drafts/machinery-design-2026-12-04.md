# Machinery design agreed with the owner, 4 December 2026

Working record of a design conversation. Not yet written into the protocol, so nothing here is a rule yet (see [the drafts README](README.md)).

## Naming rule (agreed, not yet in force)

A term must explain itself to someone away for weeks; prefer the longer contextual name. Terms go in a root GLOSSARY.md plus nested ones for a folder that is its own system (today: the company protocol). One definition per term; root points to nested; only our own or overloaded terms; the docs reviewer checks new terms against it.

## Three pillars, two lanes

Product, Tooling, Machinery. Two lanes in the same Backlog tool (product, machinery; Backlog's `project` field). Tooling friction goes to the machinery lane.

## Units of work (U1-U9)

- Milestone -> Task -> Assignment. A Team lead owns one Milestone.
- Milestone: one branch, one pull request, one full review loop; up to 8 Tasks, with no minimum. In Backlog: a top-level entry (TASK-6); its Tasks are sub-entries (TASK-6.1). Backlog's own "milestone" feature is not used (it holds only name, description, due date; verified on 1.57.4).
- Task: half a day to a day of a human developer's work; one Engineer finishes it inside its context window (soft 200k, hard 300k tokens); one commit, its own evidence, a light Task check.
- Assignment: one Engineer started once: one brief in, one report out.
- Team lead researches first (Scouts allowed, read-only) and hands each Engineer the context it needs ("context bank").
- Milestone Notes: one page; updated at each Task completion; trimmed before the pull request; holds only rejected options and why, traps, what was left out on purpose, how to prove the work. Never how, never status.
- Cost line per Assignment. Stage one (free today): tokens, tool calls, duration, brief size. Stage two (after checking both tools' transcripts): starting load, exploration, building, rework.
- "Slice" is retired (becomes Task). Old "milestone" (report moment) becomes "milestone report"; any other report to the owner is an "escalation". "Task notes" becomes "Backlog notes". The manager "examines"; only the independent Reviewer "reviews".

## Workflow words

Delivery Cycle > Flow > Stage > Step; a Round is one pass of a repeating Stage.
Delivery Cycle = one product Milestone Flow + the Pit Stop after it.

Milestone Flow, 8 Stages (names not yet reviewed by the owner): Brief (Manager), Research (Team lead + Scouts), Build (per Task), Harden (Tester, Polisher), Review (Rounds, fresh Reviewer), Prove (Team lead: evidence, pull request), Examine (Manager), Close (merge, cleanup, milestone report).

Pit Stop, 3 Stages: Agent Quick Triage, Owner Decision, Repair.

## Pit Stop rules (agreed, not yet in force)

- During a Milestone friction is only recorded (Friction Report in the Machinery Friction Inbox, docs/improvements/). Exception: friction that stops product work gets the smallest unblocking fix at once.
- Agent Quick Triage: every Friction Report gets Impact (Blocker/Critical/Major/Minor), Complexity (Small/Medium/Large), Risk (Low/Medium/High = how far a wrong fix spreads). The Manager may skip or decline items below the owner's top five; duplicates and solved ones it closes with a reason.
- Owner Decision: top five as Triage Cards, one at a time, each with the Manager's recommended outcome. Outcomes are about WHEN, never size:
  - Fix Now: Machinery Improvement Order due before the next product Milestone.
  - Schedule: Machinery Improvement Order due in the Pit Stop after the next product Milestone; does not return as a card.
  - Skip: counter +1, returns as a card; at most two skips.
  - Decline: closed with a one-line reason; reopened if seen again.
- Repair: one Team lead takes every order due now, plans and decomposes, and alone decides grouping into Milestones and pull requests. No link from a pull request back to its cards is kept.
- Catch-up: every third Delivery Cycle, or when the inbox passes 15 Friction Reports: no Skip; the inbox ends empty by fixing, scheduling or declining.

## Unscheduled work

- Findings (experienced) -> Machinery Friction Inbox -> Triage Card.
- Ideas (not experienced) -> a draft Milestone in Backlog: "Machinery Idea Draft" or "Product Idea Draft".
- OPEN: when drafts surface to the owner. The owner thinks it may belong at the start of a day; to be decided when the system is architected further.
- First Machinery Idea Draft: a kit for the explanation pages (engine + animated blocks + one shared test command, tested once; one content file per page), like the Atlas skill.

## Proof and evidence (P1-P8)

Goal: the Manager can judge from the proof alone, with high confidence, that the work really functions.

- P1 Two levels. Each Task carries light evidence: the tests that pin its behaviour and their result. Each Milestone carries full evidence.
- P2 Milestone evidence is a Proof Walk: the real feature used on the real local stack, once per acceptance criterion, covering the happy path and the high-impact edge cases.
- P3 The form follows the surface: a screen gives screenshots; an API or MCP call gives the real request and response; a background job gives the log lines and the stored rows before and after.
- P4 The Proof Walk is a script that can be run again; the Manager reruns it instead of trusting the pictures.
- P5 The Tester does the Proof Walk, not the Engineer who built the work.
- P6 Each proof is shown able to fail: the feature is broken on purpose in a scratch copy and the proof goes red.
- P7 Storage: pictures and short videos are attached to the pull request (`gh pr comment <n> --attach <file>`, GitHub CLI 2.99 or newer; 10 MB per image, 10 MB per video on a free plan; free, outside the repository's size). The Proof Walk script and its text output are committed. Google Drive is only a fallback. The repository is public: synthetic data only, never a key in a picture.
- P8 The owner receives the milestone report with five or six pictures from the Proof Walk.

## Still to discuss

- When idea drafts surface (above).
- The owner's review of the Stage names.
- Writing all of this into the protocol (its own piece of work).

For a fresh session, as the owner asked:

- The architecture of the machinery seen from higher up, including a possible start-of-day moment that follows the calendar and not the Delivery Cycle.
- The Manager role: its responsibilities are too broad today; narrow them, and define when a new Manager is created.

Added by the owner after reading the Delivery Cycle Explainer HTML (4 December 2026), all for that same session:

- **The system's name: "JZ Software Factory".**
- **What a Task is, concretely.** "Half a day to a day" is too vague. Define a Task by things an agent can check.
- **How a Task is worked is configurable, by instructions, not by a harness with config files.** The opinionated part stays (Manager, Team lead as supervisor and context bank). Below that, a project chooses its way: implementation first then tests, red-to-green test-driven development, or stricter spec-driven development. The owner leans to red-to-green as the default.
- **The Planning phase, before the Delivery Cycle.** A vague request becomes a spec through an interview and refinement. The spec is one file in the repository (product and technical decisions together; later perhaps a folder with a PRD and a spec), tracked and pushed. It is decomposed into Milestones and Tasks, and each Milestone links back to the spec. The Delivery Cycle starts from that decomposition. The Explainer HTML shows no spec input today.
- **Light coupling to Addy Osmani's agent skills.** The system must run without them and work best with them. This repository already installs them (`skills-lock.json`, source `addyosmani/agent-skills`). The owner wants to use them to the full first, then consider others (he named Matt Pocock's) or adapt them. Making the system skill-agnostic is for later.
- **The Tester's job and a new role (the owner's proposal, to design, not to argue).** The Tester writes tests (unit, integration, perhaps end-to-end) from the same context as the Implementer, without seeing the code. A new agent role runs one node that holds both the Implementer and the Tester: it joins code and tests, runs them, and judges whether a failure is the Implementer's or the Tester's, so that this does not fill the Team lead's context. That makes four levels at this node; check that both Claude Code and Codex support it (Codex allows deeper nesting; Claude Code is not verified beyond three).
- **The yardstick for every addition:** the goal is a system as autonomous as possible without losing quality. Each added agent or step is judged by whether its gain in robustness and quality outweighs its cost in tokens and time. Cost lines give the numbers.
- **Repair is not designed.** A Machinery Improvement Order runs through the Milestone Flow, but how machinery work is reviewed and proven differs from product work and is open.

Changed after that reading, already settled:

- The owner reads in three levels: a **Three-Minute Overview HTML** first (slides, one point each, moved through with Next and Previous, the gist in two to three minutes; the owner approved the name), then the **Explainer HTML** for a focused, more detailed view, then asking an agent. The Overview is added beside the Explainer HTML and does not replace it.
- A Milestone has **up to 8 Tasks**. There is no minimum, so an agent does not split work only to reach a number.
- The first Pit Stop Stage is **Agent Quick Triage** (was "Agent Rating"): quick and approximate.
- The Team lead has two jobs: it **supervises the Milestone** (owns it from plan to merged pull request) and is its **context bank**.
- One Friction Report is one finding in one file, written during the Milestone and arriving in the Machinery Friction Inbox when the pull request is merged. Nothing is extracted afterwards.

## Work in progress lives in the repository

Now a rule in `AGENTS.md`, so it is no longer part of this draft.

## Explanation pages

Two pages show this design: `docs/explain/delivery-cycle-overview.html`, the Delivery Cycle Three-Minute Overview HTML, read first, and `docs/explain/delivery-cycle.html`, the Delivery Cycle Explainer HTML. The Explainer HTML does not name this draft by path, so a search for it finds only the Overview: update both.
