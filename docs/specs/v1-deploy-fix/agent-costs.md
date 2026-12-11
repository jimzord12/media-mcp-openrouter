# Agent costs: Release Batch v1-deploy-fix

One row per session or agent, as [`v1-shared-service`'s costs](../v1-shared-service/agent-costs.md) are kept. Sessions show their cost in USD, read from the session when it finished; agents a Team lead started show tokens, as the Team lead reported them. The Manager's own session is not counted: it also ran `v1-shared-service`'s Release.

## Sessions

| # | Session | Model, effort | Cost (USD) |
|---|---|---|---|
| S1 | Product Analyst (Planning Intake) | opus, default | 1.53 |
| S2 | Solutions Architect (Spec Writing, Decomposition) | opus, default | 6.80 |
| S3 | Team lead, Milestone 1 (TASK-64), with its agents below | opus, medium | 22.25 |
| S4 | Release Engineer | opus, default | 8.81 |
| | **Total** | | **39.39** |

The Reviewers of Spec Review Rounds 1 to 4 and Milestone Map Review Rounds 1 and 2 ran inside the Solutions Architect's or the Manager's session and are counted there.

## Agents the Team lead started (Milestone 1)

| Agent | For | Model, effort | Tokens | Tool calls | Seconds |
|---|---|---|---|---|---|
| Implementer | 64.1 contract | opus, medium | 80,000 | 11 | 132 |
| Tester | 64.1 | opus, medium | 87,673 | 30 | 184 |
| Implementer | 64.1 code | opus, medium | 52,843 | 31 | 127 |
| Referee | 64.1 Round 1 | opus, medium | 22,719 | 6 | 40 |
| Implementer | 64.2 contract | opus, medium | 81,054 | 16 | 143 |
| Tester | 64.2 | opus, medium | 91,849 | 29 | 248 |
| Implementer | 64.2 code | opus, medium | 37,875 | 16 | 66 |
| Referee | 64.2 Round 1 | opus, medium | 24,922 | 6 | 41 |
| Implementer | 64.3 | opus, medium | 30,375 | 5 | 28 |
| Edge-case Tester | Harden | opus, high | 215,809 | 47 | 1,499 |
| Polisher | Harden | opus, high | 70,163 | 30 | 492 |
| Reviewer | Review Round 1 | opus, high | 154,797 | 51 | 376 |
| **Total** | 12 agents | | **950,079** | **278** | **3,376** |
