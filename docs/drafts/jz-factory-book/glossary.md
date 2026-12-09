# Glossary

Each term once. Terms from the first factory that keep their meaning are marked (kept).

| Term | Meaning |
|---|---|
| Agent Harness | The program that runs a model as an agent: Claude Code or Codex. Also called an engine |
| Engine | An Agent Harness with a model and an effort, as set in `.factory/engines.yaml` |
| Herdr | The terminal workspace manager that runs and keeps agent sessions alive, and reports their state |
| Workspace, Tab, Pane | Herdr's three levels. Here: Workspace = Release Batch, Tab = Milestone (or the Manager), Pane = one agent |
| Factory HQ | The process beside Herdr that holds the factory's state, transitions and data, and serves the Web App |
| Web App | The visual, live view of the factory, served by Factory HQ |
| `jzf` | The factory's command-line tool, used by people and agents |
| Playbook | The factory's methodology inside the package: roles, flow, predefined options, prompts |
| Event log | `.factory/events/*.jsonl` in the product repo: the durable truth of what happened |
| Release Batch (kept) | The set of work requests taken to a live version together. A Manager is started with one |
| Milestone (kept) | A slice of a Release Batch with one branch and one pull request, owned by a Team lead |
| Task (kept) | A piece of a Milestone that one Engineer finishes and proves alone |
| Step (kept) | The smallest unit of the flow, and the factory's tick: each finished Step is one commit and push |
| Manager, Team lead, Engineer (kept) | The three levels of agents. Engineers are the Implementer, Tester, Referee and the others |
| Owner Setup List | Everything only the user can do (accounts, CLIs, logins, payment), gathered up front |
| Blocker Decision | A decision only the user can take and without which the work cannot go on |
| Golden path | The one predefined, proven set of technical options the factory uses for a kind of product |
| Spec Readiness checklist | The items the Discovery Interview must fill before work starts; replaces an agent's "I'm confident" |
| Completeness loop | The part of the interview where the agent proposes what else the chosen features need to work reliably |
| Product Brief | One page the user approves at the end of the first sitting: who it is for, the features, what is out, the first release |
| Product Question | A product choice met during unattended work; the agent picks a default, logs it, and goes on; the user answers later |
| Walking skeleton | The first Release Batch: the thinnest version that deploys end to end |
| Provider Notes | A file per supported provider (host, database, and so on): how it works, its settings, its quirks, kept so the next project meets no surprise |
| Second sitting | A short session with the user during the walking skeleton, for the blockers deploying surfaces |
| Reflect | (After version 1.) A Phase before Release that compares the user's wish, the plan and what was built, with fresh eyes |
| Autopilot, Strict | Version 1's two modes for Product Questions: take the default and never ask; or wait for the user |
| Release target | Where an app runs once released. Version 1 has one: hosted (Netlify + Neon). Local comes later |
| BFF | Backend for the frontend: Next.js renders pages and calls the service, with no business logic of its own |
| Friction Report (kept) | One finding about the factory itself, written by any agent when its job ends |
| Friction Triage | The Manager's pass over the friction inbox at the end of each Release: forward to the factory's repository as GitHub issues, or drop with a reason |
| Interviewer | The role that runs Discovery with the user (was the Product Analyst) |
| Architect | The role that writes the spec on the golden path and the Milestone Map (was the Solutions Architect) |
| Context pack | What `jzf step start` returns: the role's file, the Step's instructions, at most one skill, the golden-path guides it needs, and its inputs |
| Project template | The golden path's starting repository, created by `jzf init` |
| Agent Step, Machine Step | A Step an agent does with a context pack; a Step `jzf` does deterministically (checks, merge, cleanup, records) |
| Finding record | One finding a check or review records to HQ with `jzf finding`; each check also closes with its count, zero included |
| Interview Round | One topic of the Discovery interview, committed when it ends, so a long interview can stop and resume |
