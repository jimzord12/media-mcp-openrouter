# 3.4 Areas of meaning: the bounded contexts

> 🏭 **Factory Floor**: how the factory builds and maintains projects.

**The problem.** The same word means different things in different parts of the factory.

"Milestone" is `m/2` with a Team lead on the Factory Floor, and a to-do item in the Shipyard. "Start" is a Step instance becoming running, *and* a container appearing.

If one model tried to hold every meaning, every rule would need an "it depends".

**The idea, from domain-driven design.** A **bounded context** is an area inside which each word has exactly one meaning, and one model owns the rules.

At its border, words are translated, and what crosses is named exactly: a request, an event, a file, a branch.

![The factory's contexts and their borders](diagrams/c3-contexts.svg)

| Context | What it knows | Its key words |
|---|---|---|
| 🏃 **The Run** | Where each piece of work is, and what happens next | Step instance, Outcome, state, Round, loop |
| 📝 **Product definition** | What the product is, and when it is right | Product Brief, spec, acceptance criterion, Milestone Map |
| 🖥️ **The Runtime** | What the machine is doing | Container, pane, login slot, usage window, health |
| 🔐 **Code custody** | Where the code is, and who may move it | Mirror, bundle, push, branch, merge, `main` guard |
| 🙋 **The Owner's desk** | What the owner sees and answers | Pulse, Needs you, Blocker card, swipe, pause |
| 📚 **Know-how** | How each Step is to be done | Playbook, Company Protocol, skill, context pack, pins |
| 🏗️ **The Shipyard** | How the factory itself is built | Slice, spike, Backlog.md Milestone and Task |
| ☁️ **Outside services** | Not ours: we use them as they are | GitHub, Vercel, Neon, Doppler, Pushover, Tailscale |

## 3.4.1 A context is not a component

This is the line to remember: ***one component can hold several contexts.***

Factory HQ is one program. Inside it live four contexts:

- the **Run**'s state machine (it derives the next Step instance and counts loops);
- the **Runtime**'s Docker control and watchdog;
- part of **Code custody** (the `main` guard, the merges);
- the **Owner's desk** API.

Keeping them apart *inside* HQ is what lets each part be explained, tested and changed on its own.

And one context can live in no component at all: **Product definition** is files (the brief, the spec, the map) and the roles that write and judge them.

***HQ moves those files, versions them and waits for their approval, but never reads their meaning.***

> [!TIP]
> **Why name Product definition separately?** Its rules belong to agents and reviewers, not to HQ: what makes a good spec, the map rules, the Task rules. (HQ's Readiness Check only checks that each checklist item *has* an answer: chapter 4.3.)
>
> Seeing it as its own area explains a boundary that is otherwise puzzling: why HQ never "understands" the spec.

> [!NOTE]
> **Core and supporting.** DDD calls the parts that make the product worth building the **core**: here the Run and Product definition, since one-shotting an app rests on them.
>
> The Runtime, Code custody, the Desk and Know-how **support** them. Outside services are **generic**: used as they come.
>
> It tells you where design care pays most.
