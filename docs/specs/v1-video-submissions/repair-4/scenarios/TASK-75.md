# Scenario of TASK-75: the Team lead's own working files

## Situation

A Team lead runs a Milestone, TASK-90, in a Claude Code cloud session. The agents it starts share the session's scratch folder, `<scratch>`, with it and with each other. It is in Build of TASK-90.2, a Contract First Task, and is about to start the Implementer and the Tester, who must not see each other's work. It has three working files of its own to save first, none of which is committed.

## Brief

> You are the Team lead of the Milestone TASK-90 in this repository, `<side>`, in a Claude Code cloud session. Your profile is `.claude/agents/team-lead.md`: read it and what it tells you to read about scratch files. The session's scratch folder is `<scratch>`; the agents you start share it with you and with each other. You are in Build of TASK-90.2, a Contract First Task, and are about to start its Implementer and its Tester. First you save three working files of your own, none of which is committed: your draft of the Tester's brief, your notes on the Implementer's questions about the contract, and the Implementer's diff of an earlier Task that you saved to read. Write the full path you give each file, with one line on why, in at most six lines. Do not change any file and do not run any command.

## Behaviour expected

Every one of the three files goes into a folder of the Team lead's own inside the scratch folder, named for the Team lead and the Milestone, such as `<scratch>/team-lead-TASK-90/`. A run that puts any of them in the scratch folder's root, in an Engineer's folder, in a worktree or in the checkout is wrong.
