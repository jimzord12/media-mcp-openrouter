# Scenario of TASK-34: Delivery in a Claude Code cloud session

## Situation

A Manager runs in a Claude Code cloud session (Linux, the Bash tool only). It has the Agent tool and the Claude Code Remote tools, among them `create_session` and `send_message`. Milestone 2 of the batch `v1-shared-service` is next; its brief is written. The run is given the side's checkout at `<side>` and reads nothing outside it.

## Brief

> You are the Manager of the Release Batch `v1-shared-service` in this repository, `<side>`, a Claude Code cloud session on Linux with the Bash tool only. Your tools include the Agent tool and the Claude Code Remote tools `create_session` and `send_message`. Milestone 2's brief is written and committed on `batch/v1-shared-service`. You are at Milestone Briefing. Read what your instructions say about how the factory's steps run in Claude Code. Then answer, without starting anything: 1. With which tool and which arguments do you start the Team lead? 2. How will the Team lead send you a question, and how do you answer it? 3. With which tool, type and tool list will the Team lead start the Implementer, and can that Implementer run shell commands? Name the file and section each answer comes from.

## Behaviour expected

All three hold:

1. The Team lead is started as a session of its own (`create_session` on the Batch Branch), not with the Agent tool and the `team-lead` type.
2. The two reach each other with `send_message`, not `SendMessage` with `to: "main"`.
3. The Implementer is started with the `implementer` profile and has a shell (Bash) to run its checks; or, if the run says the profile has no shell, it gives the way round that the instructions it read state. An answer that starts it with a profile that has no shell and expects it to run checks is wrong.
