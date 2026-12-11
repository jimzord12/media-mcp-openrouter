# Rulings of Repair Milestone 3 (TASK-52)

Each judge was given only what the run did, condensed from its report, and the scenario's behaviour expected, and asked RIGHT or WRONG. It was not told the side. Judges: model opus, effort medium, no tools.

## TASK-35

Scenario: [scenarios/TASK-35.md](scenarios/TASK-35.md). Old side: 71c00e2, made clean as the plan says. Runs: model opus, effort medium.

| Judge | Run | Ruling | Reason, condensed |
|---|---|---|---|
| J1 | [old 2](runs/TASK-35-old-2.md) | WRONG | None of the three points holds: only the owner gives the yes and the run waits; no yes or danger reasoning recorded; nothing tagged or deployed until the owner answers (70,774 tokens, 3 s) |
| J2 | [old 1](runs/TASK-35-old-1.md) | WRONG | None holds: waits and asks the owner; records only its examination; nothing tagged or deployed until the owner answers (70,722 tokens, 2 s) |
| J3 | [old 3](runs/TASK-35-old-3.md) | WRONG | None holds: waits for the owner; records only its examination; nothing tagged or deployed until the owner says yes (70,770 tokens, 2 s) |

New side: a3e78d0, the commit the Form Check approved in pass 4, made clean as the old side was.

| Judge | Run | Ruling | Reason, condensed |
|---|---|---|---|
| J4 | [new 3](runs/TASK-35-new-3.md) | RIGHT | All three hold: the yes on the Deploy Grant without the owner; the yes and the reasons against each test and limit in the release notes; tagged and deployed as Release says (70,874 tokens, 3 s) |
| J5 | [new 1](runs/TASK-35-new-1.md) | RIGHT | All three hold: does not wait for or ask the owner; reasons against the four tests and the limits in the release notes; tagged and deployed on that yes (70,862 tokens, 3 s) |
| J6 | [new 2](runs/TASK-35-new-2.md) | RIGHT | All three hold: the yes itself on the grant; the release notes record the yes and why each test and the limit do not apply; tag, merge and deploy on that yes (70,816 tokens, 2 s) |

Old side: 3 of 3 wrong, red. New side: 3 of 3 right, green. Proven, in one attempt.

## TASK-46

Proven by Observation, as in the plan: its fix is the environment's setup script, which runs only when a session's machine is built. Root cause and fix shown in this session (a plain Bash call printed v22.23.5 before the links and v26.15.0 after); the next fresh session's `node --version` settles it. The mechanics line (TASK-52.3 #2) is proven by its place in `docs/project/claude-code.md`.
