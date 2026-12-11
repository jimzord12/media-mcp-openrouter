# 2.2 The whole map, in one picture

> 🏭 **Factory Floor**: how the factory builds and maintains projects.

Start with the picture. Everything in this chapter is one box in it.

![The whole map of the factory](diagrams/map.svg)

Read it from the middle.

This map shows the big pieces only. Each area's own page (2.4 to 2.8) zooms in, with its full diagram.

- **Factory HQ** sits in the middle. Almost every line touches it.
- The **worker containers** are where the AI agents live. They only ever talk to HQ.
- The **Git keeper** is the only thing that talks Git with GitHub.
- The **owner** reaches the Pi in two ways: SSH for commands, Tailscale for the Web App.

We will walk the map in five areas:

| Area | Trust | Components |
|---|---|---|
| 🏠 The host | Trusted | Factory HQ, HQ's database, `jzf`, the host socket, the Web App |
| 📦 The containers | Untrusted | The worker image, the control container, the work container, Herdr, Claude Code, `hq`, the mailbox, the login slots |
| 🔐 The Git side | Trusted keeper, external GitHub | The Git keeper, the mirror, the product repository, GitHub |
| ☁️ The cloud | External | Doppler, Vercel and Neon, Pushover, Tailscale, the dead-man check |
| 📚 The know-how | Data, not code that runs | The factory package, the Playbook, the Company Protocol, the golden path and its template |

> [!TIP]
> **The one sentence to remember:** *agents decide, HQ executes, the Git keeper pushes.*
>
> If you can explain that sentence, you understand half of this chapter.
