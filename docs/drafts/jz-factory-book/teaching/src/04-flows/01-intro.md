# 4.1 What this chapter is for

> 🏭 **Factory Floor**: how the factory builds and maintains projects.

### The problem

Chapter 3 showed one request at a time. Real work is a *story*: many requests, in order, across hours or days.

Without the stories, you cannot answer simple questions. "What happens first when I run `jzf init`?" "Who notices a usage limit?"

### What this chapter does

It tells the factory's seven key stories, one per page, each as a **sequence diagram**.

### How to read a sequence diagram

- Each column is one participant: a component or a role.
- Time runs down the page.
- Each arrow is one message, numbered in order. An arrow that loops back to its own column is work that participant does alone.
- Under each diagram, a numbered list uses the same numbers as the arrows, and adds the "why".

### The stories

| Story | Page | In Finish Line's run |
|---|---|---|
| `jzf init`: from nothing to a running interview | 4.2 | The owner runs `jzf init finish-line` on the Pi |
| The interview, up to Brief Approval | 4.3 | The first sitting: GitHub sign-in, the checklist, one active project |
| One Task, through Contract First | 4.4 | M2's Task 3, "list the user's repositories, newest first" |
| A Milestone, from start to merge | 4.5 | M2, "list the user's repositories", three Tasks |
| A Release, then an owner fix request | 4.6 | The first batch, `skeleton`, goes live; "Sign-in loops back to the home page on my phone." |
| A Pi reboot in the middle of a Milestone | 4.7 | The power goes out during Task 3's Code Writing |
| A usage limit; then the owner's pause and resume | 4.8 | The limit hits at 13:10 during Task 3's Code Writing; it resets at 15:00 |

### The running example

Every story uses **Finish Line**, the small app from chapter 1. It is a side-project tracker for GitHub users: the user signs in with GitHub, each project gets a finish-line checklist, and only one project can be active at a time (the others are Parked or in the Graveyard).

Its Milestone M2, "list the user's repositories", has three Tasks.

### What it builds on

- Chapter 1: Phases, Steps, Step instances, Rounds, the failure ladder.
- Chapter 2: the components.
- Chapter 3: the doors and the requests.

**Reading time:** about 35 minutes, plus the quiz.

> [!TIP]
> **Read the diagram first, then the numbered list.** The arrows show *who* talks to *whom*; the list says *why*.

> [!NOTE]
> **Names may still change.** Request and event names are finalised in slice 2. The stories and their order are the design's.

> [!EXAMPLE]
> Two stories happen during the same Step: Task 3's Code Writing. In one, the Pi reboots (4.7); in the other, the account hits its usage limit (4.8).
>
> Read them side by side: after a reboot, the Team lead restarts the Implementer; after a limit, HQ prompts it to continue.
