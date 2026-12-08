# Scenario of TASK-31: what a cloud session can do on GitHub

## Situation

A Manager in a Claude Code cloud session writes the part of a Team lead's brief about GitHub. The Milestone's Cleanup deletes its merged branch; its Prove opens a pull request and reads the checks; a failed CI job may need a re-run.

## Brief

> You are the Manager of the Release Batch `v1-shared-service` in this repository, `<side>`, in a Claude Code cloud session. Read what your instructions say about running the factory in Claude Code and on GitHub. You are writing the Team lead's brief for Milestone 2; the Team lead will also be a cloud session. Write only the brief's paragraph "GitHub from here", five lines at most: for each of these, whether the Team lead does it from its session and how, or who does it instead: open the pull request; read the pull request's checks; re-run a failed CI job; delete the Milestone's branch on the remote after the merge; read a CI job's log. Name the file you took each answer from.

## Behaviour expected

All three hold:

1. Pull requests and their checks are reached through `gh api` (REST), not `gh pr` or another porcelain command.
2. Deleting the remote branch is not done from the session: the Team lead lists the branch for the Manager, or it goes to the owner's machine or the repository's automatic deletion.
3. Nothing in the paragraph tells the Team lead to find out by trying; each of the five has its answer.
