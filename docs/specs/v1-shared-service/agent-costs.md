# Agent costs: Release Batch v1-shared-service

Started on 7 December 2026 at the owner's request, so that each Release Batch's cost can be recorded. One row per agent the Manager started, from what the Agent tool reported when the agent finished. The model and effort are the profile's.

**What this does not hold:** money for the agents of the first table, and the owner's plan usage. The Manager's own session, which this note once left out, is row S17. The Solutions Architect's and the Product Analyst's sessions, which this note once left out, are rows S14 and S13, read from their sessions when they were archived.

## Planning and Decomposition

| # | Date | Agent | For | Model, effort | Tokens | Tool calls | Minutes |
|---|---|---|---|---|---|---|---|
| 1 | 7 Dec 2026 | Reviewer | Spec Review Round 1, first start | opus, high | not reported (stopped) | – | – |
| 2 | 7 Dec 2026 | Agent docs reviewer | The decision-rights change on deploys, pass 1 | opus, high | 72,667 | 24 | 2 |
| 3 | 7 Dec 2026 | Reviewer | Spec Review Round 1 | opus, high | 152,064 | 35 | 7 |
| 4 | 7 Dec 2026 | Reviewer | Spec Review Round 2 | opus, high | 157,401 | 26 | 10 |
| 5 | 7 Dec 2026 | Reviewer | Spec Review Round 3 | opus, high | 153,533 | 28 | 10 |
| 6 | 7 Dec 2026 | Reviewer | Spec Review Round 4 | opus, high | 180,393 | 33 | 12 |
| 7 | 7 Dec 2026 | Reviewer | Spec Review Round 5 | opus, high | 155,786 | 24 | 9 |
| 8 | 7 Dec 2026 | Reviewer | Spec Review Round 6 | opus, high | 204,496 | 29 | 14 |
| 9 | 7 Dec 2026 | Reviewer | Spec Review Round 7 (verification) | opus, high | 125,577 | 9 | 8 |
| 10 | 7 Dec 2026 | Reviewer | Spec Review Round 8 (the diff) | opus, high | 61,764 | 10 | 2 |
| 11 | 7 Dec 2026 | Reviewer | Milestone Map Review Round 1 | opus, high | 105,327 | 11 | 5 |
| 12 | 7 Dec 2026 | Reviewer | Milestone Map Review Round 2 | opus, high | 118,017 | 14 | 4 |
| 13 | 7 Dec 2026 | Reviewer | Milestone Map Review Round 3 | opus, high | 82,885 | 9 | 2 |
| 14 | 7 Dec 2026 | Reviewer | Milestone Map Review Round 4 (the diff) | opus, high | 49,417 | 7 | 1 |
| 15 | 7 Dec 2026 | Implementer | A probe: has the profile a shell in a cloud session? (no) | opus, medium | 10,010 | 0 | under 1 |
| 16 | 7 Dec 2026 | Team lead | A probe: can a sub-agent Team lead start agents in a cloud session? (no) | fable, medium | 77,154 | 2 | under 1 |

**Sum so far:** 1,706,491 tokens over 15 reporting agents.

## Sessions the Manager started

Cost as the session's own record reports it (`cost_usd`), read by the Manager.

| # | Agent | For | Model, effort | Cost so far | Read on |
|---|---|---|---|---|---|
| S1 | Team lead | Milestone 1 (TASK-23), finished; its Engineers', Referees' and Reviewers' rows are in #75's description | Fable 5.2, then Opus 5.5 (switched by the owner); effort not set | $97.89, final | 8 Dec 2026, archived |
| S2 | Research session | Plan-usage tooling, dropped by the owner | Opus 5.5, medium | about $3.00 | 8 Dec 2026, archived |
| S3 | Machinery design session | Machinery improvements and the Harness, with the owner; outside this batch's work (its book merged to `main` as #78) | Opus 5.5 | $37.06 | 9 Dec 2026, finished |
| S4 | Team lead | Repair of the Pit Stop after Milestone 1 (TASK-42 to 44, #79 to #81); its 121 agents, about 9.4M tokens, are in `repair-1/evidence-milestone-*.md` | Opus 5.5 | $59.47, final | 9 Dec 2026, archived |
| S5 | Team lead | Milestone 2 (TASK-24), finished; its 38 agents, about 4.54M tokens, are in #82's description | Opus 5.5, medium | $111.49, final | 9 Dec 2026, archived |
| S6 | Factory design session (Docker-first) | The Docker-first final draft of the JZ Factory design book, with the owner; outside this batch's work (merged to `main` as #85) | Opus 5.5 | $80.33, final | 10 Dec 2026, archived |
| S7 | Team lead | Repair of the Pit Stop after Milestone 2, Repair Milestones 1 and 2 (TASK-50, TASK-51; #84, #87); handed over by succession (decision 67). Its agents are in `repair-2/evidence-milestone-1.md` and `-2.md` | Opus 5.5, medium | $51.47, final | 10 Dec 2026, archived |
| S8 | Team lead | Repair of the Pit Stop after Milestone 2, Repair Milestones 3 and 4 (TASK-52, TASK-53; #88, #89), and the Node 26 cause; handed over by succession (decision 75). Its agents are in `repair-2/evidence-milestone-3.md` and `-4.md` | Opus 5.5, medium | $48.99, final | 10 Dec 2026, archived |
| S9 | Team lead | Repair of the Pit Stop after Milestone 2, Repair Milestones 5 and 6 (TASK-54, TASK-55; #90, #91), the Repair's end. Its agents are in `repair-2/evidence-milestone-5.md` and `-6.md`. The Repair's three Team leads together: $135.21 | Opus 5.5, medium | $34.75, final | 10 Dec 2026, archived |
| S10 | Team lead | Milestone 3 (TASK-25, live service, #92), finished; its 35 agents, about 2.72M tokens, are in #92's description | Opus 5.5, medium | $73.85, final | 11 Dec 2026, archived |
| S11 | Two test sessions | The compact-window checks of decisions 88 and 89, read-only (the first also proposed the setup-script change the owner approved) | Opus 5.5, low | $0.70 + $0.63 = $1.33, final | 11 Dec 2026, archived |
| S12 | Team lead | Repair of the third Pit Stop (TASK-61, 62, 63; #93, #94, #95), finished; its agents' tokens are in each Repair Milestone's evidence in `repair-3/` | Opus 5.5, medium | $41.59, final | 11 Dec 2026, archived |
| S13 | Product Analyst | Planning Intake, the Intent Interview and the product side of Option Shaping for this batch | Opus 5.5, medium | $8.03, final | 11 Dec 2026, archived |
| S14 | Solutions Architect | Technical Options, Spec Writing, Spec Approval and Decomposition for this batch | Opus 5.5 | $48.62, final | 11 Dec 2026, archived |
| S15 | Repository survey | A read-only map of the repository for a later tidy-up (`drafts/repository-map`); outside this batch's work | Opus 5.5 | $2.02, final | 11 Dec 2026, archived |
| S16 | Release Engineer | The Release of `v1.0.0` and its rollback | in the session's record | $20.50, final | 22 Dec 2026, archived |
| S17 | The Manager itself | This batch and `v1-deploy-fix` together; neither batch's costs count it elsewhere | in the session's record | $187.53 | 22 Dec 2026 |

## The owner's readings

| When | Plan usage | API cost | Note |
|---|---|---|---|
| | | | |
