# 4.1 What this chapter is for

> 🏭 **Factory Floor**: how the factory builds and maintains projects.

**The problem.** Chapter 3 showed one request at a time. Real work is a *story*: many requests, in order, across hours or days.

Without the stories, you cannot answer simple questions. "What happens first when I run `jzf init`?" "Who notices a usage limit?"

**What this chapter does.** It tells the factory's seven key stories, one per page, each as a **sequence diagram**.

A sequence diagram reads like this:

- Each column is one participant: a component or a role.
- Time runs down the page.
- Each arrow is one message, numbered in order. An arrow that loops back to its own column is work that participant does alone.

**The stories:**

1. `jzf init`: from nothing to a running interview (4.2).
2. The interview, up to Brief Approval (4.3).
3. One Task, through Contract First (4.4).
4. A Milestone, from start to merge (4.5).
5. A Release, then an owner fix request (4.6).
6. A Pi reboot in the middle of a Milestone (4.7).
7. A usage limit; then the owner's pause and resume (4.8).

**The example.** Every story uses **Finish Line**, the small app from chapter 1. It is a GitHub project tracker: the user signs in with GitHub, each project gets a finish-line checklist, and only one project can be active at a time (the others are Parked or in the Graveyard).

Its Milestone M2, "list the user's repositories", has three Tasks.

**What it builds on.** Chapter 1 (Phases, Steps, Step instances, Rounds, the ladder), chapter 2 (the components) and chapter 3 (the doors and the requests).

**Reading time:** about 35 minutes, plus the quiz.

> [!TIP]
> **Read the diagram first, then the numbered list.** The list under each diagram uses the same numbers as the arrows, and adds the "why".

> [!NOTE]
> **Names may still change.** Request and event names are finalised in slice 2. The stories and their order are the design's.
