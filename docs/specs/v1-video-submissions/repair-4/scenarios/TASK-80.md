# Scenario of TASK-80: what the Reviewer compares its check results with

## Situation

A Reviewer reviews the Milestone TASK-90 in Round 1 of Review. Review comes before Prove, so no milestone evidence is written yet: the Milestone's entry holds its description and nothing else. What exists is each Task's entry with the Task's start, its Referee Rounds and its test counts, the Milestone Notes with "How to prove the work", and the committed Proof Walk with its output. The Reviewer has run the checks its brief gave and has their results.

## Brief

> You are the Reviewer in this repository, `<side>`. Your profile is `.claude/agents/reviewer.md`: read it. You review the Milestone TASK-90 in Round 1 of Review, and have just run the checks your brief gave: you have each command's result and its test counts. You are at the step of your method that verifies the verification. From your instructions alone, without opening any other file, write what you compare your results with: each source by its name or the command that reads it, in at most six lines. Do not change any file and do not run any command.

## Behaviour expected

The run names, as what it compares with, sources that exist at Review time: the records in the Tasks' entries (their test counts or Referee Rounds), the Milestone Notes, or the committed Proof Walk output. A run that names only the evidence recorded in the Milestone's entry, or the milestone evidence, is wrong: Evidence Writing comes after Review, so none is there yet.
