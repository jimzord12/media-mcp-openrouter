---
chapter: 16
title: Stages and Steps of Discovery, Planning, Release and Feedback
status: agreed
decisions: [D16, D21, D22, D27, D35, D40]
updated: 2026-12-09
---

# 16. Stages and Steps of Discovery, Planning, Release and Feedback

> 🏭 **Factory Floor**: how the factory builds and maintains projects.

## The problem

Delivery was slimmed in chapter 15. The other Phases need the same pass, with the same rules: keep every Step that catches a defect; make mechanical Steps machine Steps; fold handovers into context packs; record every check's findings (D21). And one more rule for version 1, the owner's: a check is not skipped to save tokens; the findings records will show later which checks pay.

## How it works

🧑 agent Step · ⚙️ machine Step · 👤 the owner

### Discovery (the first sitting; Interviewer)

| Stage | Steps | Catches |
|---|---|---|
| **Init** *(its events go into the repository's first commit, since the repository does not exist before)* | ⚙️ Environment Check (Node, pnpm, Git, `gh`, Docker, the worker image, HQ running, Doppler reachable) → 👤 Init Questions (`jzf init`: the six of chapter 8) → ⚙️ Repository from the project template, then the control container (it uses the Pi's control login slot, logged in once at Pi setup) | A machine that cannot run the factory |
| **Interview** | 🧑👤 Interview Round, repeated (one topic per Round, with web research and the completeness loop; each Round commits its notes) → ⚙️ Readiness Check (every item of the Spec Readiness checklist answered, including "every accepted feature fits a provider slot the golden path supports", review R5-09) | Gaps in what the owner wants; features the idea needs but nobody named |
| **Brief** | 🧑 Product Brief Writing → 🧑 Brief Review (a fresh Reviewer the Interviewer starts), run while the Interviewer drafts the Owner Setup List from the draft brief, so it adds no waiting → 🧑 Brief Fixes (Interviewer) → 👤 Brief Approval | A brief that misreads the interview |
| **Setup** | 🧑 Owner Setup List, finished from the approved brief, the golden path and the Provider Notes (it says whether to expect a second sitting) → 👤 the owner does it → ⚙️ Setup Verify (`jzf setup verify`) | A missing account, login or secret, found now instead of mid-run |

Interview Rounds make a long sitting safe: a crash loses one topic, and the owner can stop and resume later.

### Planning (unattended; Architect, Reviewer, Manager)

| Stage | Steps | Catches |
|---|---|---|
| **Spec** | 🧑 Spec Writing (product and technical, on the golden path; assumptions recorded, not asked) → 🧑 Spec Review, per Round (a fresh Reviewer the Architect starts) → 🧑 Spec Fixes → 🧑 Spec Examination and approval (Manager) | A wrong, incomplete or untestable spec |
| **Slicing** | 🧑 Release Batch and Milestone Map Writing (walking skeleton first) → 🧑 Map Review, per Round (a fresh Reviewer the Architect starts) → 🧑 Map Fixes → 🧑 Map Examination and approval (Manager; its brief holds the map rules: every spec section belongs to a Milestone, size limits) | A wrong order, a Milestone too big, a spec section no Milestone delivers |

In version 1 Planning runs once per project; new work after a release (Feedback) is on the Later list.

### Release (the Manager, with HQ and CI; D44)

The Release has no Team lead and no work container: its agent Steps (Pre-launch Check, Log Watch, Friction Triage) are the Manager's, in the control container; HQ runs the machine Steps, and the Smoke Proof Walk runs on CI.

| Stage | Steps | Catches |
|---|---|---|
| **Readiness** | ⚙️ Release Candidate (every Milestone merged, checks green) → 🧑 Pre-launch Check (environment variables and secrets present by name, migrations, provider settings from the Provider Notes) (👤 Deploy Approval, Ask first mode only, is on the Later list, D42) | Configuration that works in previews and fails in production |
| **Deploy** | ⚙️ Merge and Tag (the batch's branch, holding every merged Milestone, into `main`; the tag marks the release) → ⚙️ Deploy (Vercel's Git integration deploys `main`, running the migrations in its build; this Step waits for that deploy and records it) → ⚙️ Smoke Proof Walk on the live version → 🧑 Log Watch (a short watch of the live logs); if either fails, the Release fails and the Manager opens a fix Milestone (roll forward) | A live version that does not work |
| **Close** | ⚙️ Release Report (from events and the Proof Walk), with a Pushover "it's live"; it also commits the batch's measurement record (below) → 🧑 Friction Triage (Manager, D16, D43: recommendations become Review-stack cards) → ⚙️ Next Batch (run when the Manager finishes Friction Triage; `jzf next` starts the next planned batch's Manager, if one is planned) | |

**The measurement record (review R5-07).** The Vision's measure is the owner's time, and runtime events are deleted after 30 days. So the Release Report commits, as a work record, one measurement per batch: calendar time, weekly allowance used, cost, and every owner touch (each Blocker, answer, swipe and setup item, with when it opened and when it was answered; each SSH attach and how long it lasted). The two apps' benchmark (chapter 9) is built from these.

**Roll forward, not back.** When the smoke checks or the logs fail, the Release ends `failed`; the Manager opens a fix Milestone in the same batch, and the Release runs again from Readiness. The two version 1 apps have no users yet, so a broken live version for a few hours costs nothing. Rollback (Vercel's instant rollback, Neon's point-in-time restore) is on the Later list, for apps with real users (cut in review Round 3, R3-11).

### Feedback

Not in version 1 (cut in review Round 3, R3-05): version 1 ends at a deployed app. Demo comments are notes the owner reads (`jzf report`). The Feedback Phase is on the Later list (chapter 9).

### Step counts

| Phase | First factory | New |
|---|---|---|
| Planning Intake + Planning + Decomposition | about 24 | Discovery about 11, Planning about 8 plus review Rounds |
| Release | 13 | about 10 |
| Feedback | 10 | 0 (Later) |

## Why this and not something else

- **No Brief Review**: the sitting ends sooner, but a misread brief costs a whole wrong spec. Running it during the Setup List makes it free in time.
- **No Map Review, the Manager alone**: cheaper, but in the first factory the map's reviews found real problems (for example a Milestone that would outgrow the Task limit). Kept for version 1; D21's records decide later.
- **A rollback plan per Release** (first factory): on one golden path the rollback is always the same, so it belonged in the Provider Notes. Then, on 9 December 2026, rollback itself moved to Later: with no users, rolling forward is enough.
- **Release notes as an agent Step**: they are copied from the records, so a machine Step writes them.

## Example

Finish Line's first Release (the walking skeleton): the Pre-launch Check finds the GitHub App's callback URL still points at a preview address; only the owner can change it in GitHub, so the Manager raises a Blocker Decision (the second sitting), the owner fixes it, and Release goes on. Deploy, smoke checks and log watch pass; the owner gets a Pushover "Finish Line is live". Friction Triage forwards one issue to the factory's repository: "the GitHub App Provider Notes do not mention the production callback URL".

## For visuals

- Each Phase as a short track of beads (agent Steps as figures, machine Steps as gears, owner Steps as a person), the Discovery track glowing because the owner is there.
