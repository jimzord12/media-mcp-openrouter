# 3.1 What this chapter is for

> 🏭 **Factory Floor**: how the factory builds and maintains projects.

### The problem

Chapter 2 placed every component on the map. A map does not say what travels along the roads.

Which component asks which, through what door, carrying what?

Get that wrong, and the trust line of [2.3](../02-components/03-trust.md) means nothing: one stray road, and an untrusted container reaches GitHub.

### What you will be able to do after it

- Name the three doors into Factory HQ, and who uses each.
- Follow one request from an agent to HQ and back, step by step.
- Explain a **bounded context**, and why one component (HQ) holds four of them.
- For any border between two areas, say what crosses it: the request, the event, the file or the branch.
- Spot a word that changes meaning when it crosses a border.

### What it builds on

Chapter 1 (the work tree, the flow tree, the [Step instance](../01-concepts/06-cross.md)) and chapter 2 (the components and the trust line).

### What it leaves for later

- The exact fields of every request and event are in the **interface catalogue** (I.1 to I.4), the reference part after the chapters.
- *Whole stories over time* (init, a Task, a Release, a reboot) are chapter 4.

**Reading time:** about 30 minutes, plus the quiz.

> [!NOTE]
> **Names may still change.** The design fixes the *channels* now. The exact names and arguments of requests and events are finalised in slice 2 (the build step that makes them). This chapter uses the names the design uses today.

> [!EXAMPLE]
> One moment from Finish Line's run, followed through this chapter: the Referee finishes Refereeing on Task 3 of M2.
>
> Through which door does that reach HQ (3.2)? How does HQ check it (3.3)? How does the code reach GitHub (3.6)?
