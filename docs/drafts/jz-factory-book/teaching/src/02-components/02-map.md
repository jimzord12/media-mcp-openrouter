# 2.2 The whole map, in one picture

> 🏭 **Factory Floor**: how the factory builds and maintains projects.

### The problem

Twenty parts are too many to learn one by one.

So start with the picture. Everything in this chapter is one card in it.

![The whole map of the factory](../diagrams/map.d2)

### How to read the diagram

Read it from the middle.

This map shows the big pieces only. Each area's own page (2.4 to 2.8) zooms in, with its full diagram.

- **Factory HQ** sits in the middle. Almost every line touches it.
- The **worker containers** are where the AI agents live. They only ever talk to HQ.
- The **Git keeper** is the only thing that talks Git with GitHub.
- The **owner** reaches the Pi in two ways: SSH (a secure remote terminal) for commands, Tailscale (a private network between the owner's devices and the Pi) for the Web App.

### The five areas

We will walk the map in five areas:

| Area | Trust | Components | Example |
|---|---|---|---|
| 🏠 The host | Trusted | Factory HQ, HQ's database, `jzf`, the host socket, the Web App | HQ starts M2's work container |
| 📦 The containers | Untrusted | The worker image, the control container, the work container, Herdr, Claude Code, `hq`, the mailbox, the login slots | Task 3's Implementer writes code in M2's work container |
| 🔐 The Git side | Trusted keeper, external GitHub | The Git keeper, the mirror, the product repository, GitHub | The Git keeper pushes Task 3's code to GitHub |
| ☁️ The cloud | External | Doppler, Vercel and Neon, Pushover, Tailscale, the dead-man check | Pushover tells the owner's phone "Finish Line needs you: 1 decision" |
| 📚 The know-how | Data, not code that runs | The factory package, the Playbook, the Company Protocol, the golden path and its template | The Playbook says Refereeing comes after Code Writing |

> [!TIP]
> **The one sentence to remember:** *agents decide, HQ executes, the Git keeper pushes.*
>
> If you can explain that sentence, you understand half of this chapter.

> [!EXAMPLE]
> Task 3's Implementer *decides* its code is done. Factory HQ *executes*: it checks the request and records it. The Git keeper *pushes* the code to Finish Line's repository on GitHub. Page [2.9](09-one-job.md) follows this one job through every area.
