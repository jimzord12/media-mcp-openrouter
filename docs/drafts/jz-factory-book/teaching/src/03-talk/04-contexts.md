# 3.4 Areas of meaning: the bounded contexts

> 🏭 **Factory Floor**: how the factory builds and maintains projects.

### The problem

The same word means different things in different parts of the factory.

"Milestone" is `m/2` with a Team lead on the Factory Floor, and a to-do item in the Shipyard. "Start" is a Step instance becoming running, *and* a container appearing.

If one model tried to hold every meaning, every rule would need an "it depends".

### What it is

The idea comes from **domain-driven design** (DDD, a way of designing software around the words of the problem).

A **bounded context** is an area inside which each word has exactly one meaning, and one model owns the rules.

At its border, words are translated, and what crosses is named exactly: a request, an event, a file, a branch.

![The factory's contexts and their borders](../diagrams/c3-contexts.d2)

### How to read the diagram

- **Each card is one context.** Its second line says what kind it is (core, supporting, generic, separate: see the note at the end of the page).
- **Each arrow is a border crossing,** labelled with what crosses it.
- **The Run is in the middle** because almost everything crosses into or out of it. The dashed arrow to the Shipyard is the one that barely integrates (3.9.2).

| Context | What it knows | Its key words | Example |
|---|---|---|---|
| 🏃 **The Run** | Where each piece of work is, and what happens next | Step instance, Outcome, state, Round, loop | Task 3's Refereeing, Round 2, is running |
| 📝 **Product definition** | What the product is, and when it is right | Product Brief, spec, acceptance criterion, Milestone Map | Finish Line's Approved Spec |
| 🖥️ **The Runtime** | What the machine is doing | Container, pane, login slot, usage window, health | M2's work container is up |
| 🔐 **Code custody** | Where the code is, and who may move it | Mirror, bundle, push, branch, merge, `main` guard | Task 3's commit is pushed to M2's branch |
| 🙋 **The Owner's desk** | What the owner sees and answers | Pulse, Needs you, Blocker card, swipe, pause | The callback-address Blocker in Needs you |
| 📚 **Know-how** | How each Step is to be done | Playbook, Company Protocol, skill, context pack, pins | The Code Writing instructions in the Playbook |
| 🏗️ **The Shipyard** | How the factory itself is built | Slice, spike, Backlog.md Milestone and Task | A new version of the factory package |
| ☁️ **Outside services** | Not ours: we use them as they are | GitHub, Vercel, Neon, Doppler, Pushover, Tailscale | GitHub, holding Finish Line's code |

> [!NOTE]
> **Core and supporting.** DDD calls the parts that make the product worth building the **core**: here the Run and Product definition, since one-shotting an app rests on them.
>
> The Runtime, Code custody, the Desk and Know-how **support** them. Outside services are **generic**: used as they come.
>
> It tells you where design care pays most.

> [!EXAMPLE]
> The word "Milestone" in Finish Line's run means M2: a branch, `m/2`, with its own Team lead.
>
> In the Shipyard, where the factory itself is built, a "Milestone" is a to-do item in Backlog.md. Same word, two contexts.

## 3.4.1 A context is not a component

### What it is not

This is the line to remember: ***one component can hold several contexts.***

Factory HQ is one program. Inside it live four contexts:

- the **Run**'s state machine (it derives the next Step instance and counts loops);
- the **Runtime**'s Docker control and watchdog;
- part of **Code custody** (the `main` guard, the merges);
- the **Owner's desk** API.

Keeping them apart *inside* HQ is what lets each part be explained, tested and changed on its own.

### Good to know

One context can live in no component at all: **Product definition** is files (the brief, the spec, the map) and the roles that write and judge them.

***HQ moves those files, versions them and waits for their approval, but never reads their meaning.***

> [!TIP]
> **Why name Product definition separately?** Its rules belong to agents and reviewers, not to HQ: what makes a good spec, the map rules, the Task rules. (HQ's Readiness Check only checks that each checklist item *has* an answer: chapter 4.3.)
>
> Seeing it as its own area explains a boundary that is otherwise puzzling: why HQ never "understands" the spec.

> [!EXAMPLE]
> Finish Line's Approved Spec reaches `main` at Plan Merge, and HQ does that merge.
>
> Whether the spec is any good was judged before that, by the roles that wrote and reviewed it. HQ never read it.
