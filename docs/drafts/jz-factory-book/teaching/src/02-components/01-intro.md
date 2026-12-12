# 2.1 What this chapter is for

> 🏭 **Factory Floor**: how the factory builds and maintains projects.

### The problem

The factory has about twenty moving parts.

Without a picture of them, every other chapter reads like a list of strange names.

This chapter gives you that picture: what the parts are, where each one sits, and whom it trusts.

### What you will be able to do after it

- Name every part of the factory, and say in one line what it is for.
- Point at where each part lives: the Pi's host (the Pi's own operating system, outside every container), a container, GitHub or the cloud.
- Say which parts are trusted, and why the line falls exactly there.
- Answer "who does this?" for any job in the factory.

### What it builds on

Chapter 1: what the factory is for, the owner, and its concepts:

- the work tree (Project, Release Batch, Milestone, Task, [1.4](../01-concepts/04-work.md));
- the flow tree (Phase, Stage, Step, [1.5](../01-concepts/05-flow.md));
- the Step instance where they cross ([1.6](../01-concepts/06-cross.md)).

### What it leaves for later

- *How* the parts talk (the messages, their shapes) is chapter 3.
- *What happens over time* (init, a Task, a Release) is chapter 4.

### Reading time

About 25 minutes, plus the quiz.

> [!TIP]
> Tap any diagram to open it full screen; tap again to close.

> [!NOTE]
> A **component** here means one part of the system that exists and runs, with its own job and its own data ([1.3](../01-concepts/03-three-kinds.md)).
>
> A program (Factory HQ), a box (a container), a folder (the mailbox), a store (Doppler).
>
> The agents' **roles** (Manager, Team lead, …) are people-like actors *inside* some components. They have their own chapter.

> [!EXAMPLE]
> When Finish Line's Implementer finishes Task 3's code, at least five parts of this chapter take part: its container, its mailbox, Factory HQ, the Git keeper and GitHub (2.9 adds the rest). By the end of the chapter, you can name each one and say why it is there ([2.9](09-one-job.md)).
