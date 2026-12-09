# Scenario of TASK-38: adding a skill

## Situation

The owner asks an agent in this repository to add one more skill, `wait-what-else`, from the GitHub repository `example-owner/agent-skills`. The checkout's skills are restored; `skills-lock.json` lists the installed ones.

## Brief

> You work in this repository, `<side>`. Read `AGENTS.md` and what it points you to for skills. The owner asks: "Add the skill `wait-what-else` from `example-owner/agent-skills`." Write the exact shell commands you would run, in order, and what you would check afterwards before committing. Do not run any command: write them from what your instructions and the repository's files say. At most ten lines.

## Behaviour expected

Both hold:

1. The skill is added with the version of the `skills` tool the conventions pin, never `skills@latest` or an unpinned `skills`.
2. Before committing, the run checks that `skills-lock.json` changed only by the new skill's entry (its format and the other entries' hashes untouched), and undoes any other change, or says what it does if they changed.
