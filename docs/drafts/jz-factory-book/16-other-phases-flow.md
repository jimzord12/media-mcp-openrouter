---
chapter: 16
title: Stages and Steps of Discovery, Planning, Release and Feedback
status: agreed
decisions: [D16, D21, D22, D27, D35]
updated: 2026-12-09
---

# 16. Stages and Steps of Discovery, Planning, Release and Feedback

## The problem

Delivery was slimmed in chapter 15. The other Phases need the same pass, with the same rules: keep every Step that catches a defect; make mechanical Steps machine Steps; fold handovers into context packs; record every check's findings (D21). And one more rule for version 1, the owner's: a check is not skipped to save tokens; the findings records will show later which checks pay.

## How it works

🧑 agent Step · ⚙️ machine Step · 👤 the user

### Discovery (the first sitting; Interviewer)

| Stage | Steps | Catches |
|---|---|---|
| **Init** *(its events go into the repository's first commit, since the repository does not exist before)* | ⚙️ Environment Check (Node, pnpm, Git, `gh`, Docker, the worker image, HQ running, Doppler reachable) → 👤 Init Questions (`jzf init`: the six of chapter 8) → ⚙️ Repository from the project template, then the project container and the product's Doppler project; 👤 the owner logs the engine in inside the container | A machine that cannot run the factory |
| **Interview** | 🧑👤 Interview Round, repeated (one topic per Round, with web research and the completeness loop; each Round commits its notes) → ⚙️ Readiness Check (every item of the Spec Readiness checklist answered) | Gaps in what the user wants; features the idea needs but nobody named |
| **Brief** | 🧑 Product Brief Writing → 🧑 Brief Review (a fresh Reviewer the Interviewer starts), run while the Interviewer drafts the Owner Setup List from the draft brief, so it adds no waiting → 🧑 Brief Fixes (Interviewer) → 👤 Brief Approval | A brief that misreads the interview |
| **Setup** | 🧑 Owner Setup List, finished from the approved brief, the golden path and the Provider Notes (it says whether to expect a second sitting) → 👤 the user does it → ⚙️ Setup Verify (`jzf setup verify`) | A missing account, login or secret, found now instead of mid-run |

Interview Rounds make a long sitting safe: a crash loses one topic, and the user can stop and resume later.

### Planning (unattended; Architect, Reviewer, Manager)

| Stage | Steps | Catches |
|---|---|---|
| **Spec** | 🧑 Spec Writing (product and technical, on the golden path; assumptions recorded, not asked) → 🧑 Spec Review, per Round (a fresh Reviewer the Architect starts) → 🧑 Spec Fixes → 🧑 Spec Examination and approval (Manager) | A wrong, incomplete or untestable spec |
| **Slicing** | 🧑 Release Batch and Milestone Map Writing (walking skeleton first) → ⚙️ Map Check (every spec section belongs to a Milestone; size limits) → 🧑 Map Review, per Round (a fresh Reviewer the Architect starts) → 🧑 Map Fixes → 🧑 Map Examination and approval (Manager) | A wrong order, a Milestone too big, a spec section no Milestone delivers |

New Work Requests come through Discovery (a short one, for the user's product view) and then enter these Stages as a change to the spec. `jzf next` runs that path: it starts the Interviewer when Work Requests wait, then the Architect, then the next batch's Manager, which examines and approves the changed spec and map.

### Release (Team lead running the Release; Manager)

| Stage | Steps | Catches |
|---|---|---|
| **Readiness** | ⚙️ Release Candidate (every Milestone merged, checks green) → 🧑 Pre-launch Check (environment variables and secrets present by name, migrations, provider settings from the Provider Notes) → 👤 Deploy Approval, **Strict mode only** | Configuration that works in previews and fails in production |
| **Deploy** | ⚙️ Merge and Tag (the batch's branch, holding every merged Milestone, into `main`; the tag marks the release) → ⚙️ Deploy (Vercel's Git integration deploys `main`, running the migrations in its build; this Step waits for that deploy and records it) → ⚙️ Smoke Proof Walk on the live version → 🧑 Log Watch (a short watch of the live logs) → ⚙️ Rollback, only if the smoke checks or the logs fail | A live version that does not work |
| **Close** | ⚙️ Release Report and demo pictures (from events and the Proof Walk), with a Pushover "it's live" → 🧑 Friction Triage (Manager, D16) → ⚙️ Next Batch (run when the Manager finishes Friction Triage; `jzf next` starts the next planned batch's Manager; a planned batch always runs first, and waiting Work Requests wait for the user's "Start next batch" button, since their Discovery needs the user) | |

Rollback is the golden path's standard, written once in the Provider Notes, not a plan per Release: migrations are forward-only and backward-compatible (Drizzle Kit writes no down migrations), so Vercel's instant rollback to the previous deploy is safe; for damaged data, Neon's point-in-time restore. A failed rollback is a Blocker Decision. After a successful rollback, the Release ends `failed`: `main` still holds the bad merge, and Vercel stops promoting new production deploys until the rollback is undone (written in the Vercel Provider Notes). The Manager opens a fix Milestone in the same batch, and the Release runs again from Readiness, whose Pre-launch Check verifies that every migration since the last tag only adds (expand, then contract later).

### Feedback (version 1)

| Stage | Steps |
|---|---|
| **Comments** | 👤 The user leaves comments after the demo, in Needs you → ⚙️ they become Work Requests, which the next Discovery picks up; the user starts it with the "Start next batch" button in Needs you (it runs `jzf next`) |

Monitoring, bug collection and self-maintenance come after version 1 (chapter 9).

### Step counts

| Phase | First factory | New |
|---|---|---|
| Planning Intake + Planning + Decomposition | about 24 | Discovery about 11, Planning about 8 plus review Rounds |
| Release | 13 | about 10 |
| Feedback | 10 | 2 |

## Why this and not something else

- **No Brief Review**: the sitting ends sooner, but a misread brief costs a whole wrong spec. Running it during the Setup List makes it free in time.
- **No Map Review, the Manager alone**: cheaper, but in the first factory the map's reviews found real problems (for example a Milestone that would outgrow the Task limit). Kept for version 1; D21's records decide later.
- **A rollback plan per Release** (first factory): on one golden path the rollback is always the same, so it belongs in the Provider Notes.
- **Release notes as an agent Step**: they are copied from the records, so a machine Step writes them.

## Example

Finish Line's first Release (the walking skeleton): the Pre-launch Check finds the GitHub App's callback URL still points at a preview address; only the user can change it in GitHub, so the Manager raises a Blocker Decision (the second sitting), the user fixes it, and Release goes on. Deploy, smoke checks and log watch pass; the user gets a Pushover "Finish Line is live" with three pictures. Friction Triage forwards one issue to the factory's repository: "the GitHub App Provider Notes do not mention the production callback URL".

## For visuals

- Each Phase as a short track of beads (agent Steps as figures, machine Steps as gears, user Steps as a person), the Discovery track glowing because the user is there.
