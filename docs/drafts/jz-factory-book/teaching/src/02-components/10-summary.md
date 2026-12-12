# 2.10 Summary: the page to reread in month four

> 🏭 **Factory Floor**: how the factory builds and maintains projects.

### The map

- 🏠 **Host (trusted):** **Factory HQ** checks, executes, records and keeps time. It is not an AI. Only it controls Docker. **`jzf`** is the owner's CLI, through the host socket. HQ serves the **Web App**.
- 📦 **Containers (untrusted):** one 🧠 **control** container per project (Interviewer, Architect, Manager; never runs product code) and one 🔨 **work** container per Milestone (Team lead, Engineers). Each has its own Herdr, clone, mailbox and login slot. Internet only.
- 🔐 **Git side:** the **Git keeper** is the only thing that pushes. It holds the **mirrors** and HQ's GitHub tokens. Work goes out as a bundle; code comes in through the read-only mirror.
- ☁️ **Cloud:** **Doppler** (the factory's secrets), **Vercel + Neon** (the products and their secrets), **Pushover**, **Tailscale**, the **dead-man check**.
- 📚 **Know-how:** the **factory package** holds the **Company Protocol** (who), the **Playbook** (what, Step by Step) and the **golden path** (how to build). HQ turns them into one context pack per Step.

### The rules behind the map

- Agents decide, HQ executes, the Git keeper pushes.
- No container holds a GitHub token, a Doppler token or a product secret.
- A container talks only to HQ, only through its mailbox, and HQ knows it by its folder.
- `jzf` is the owner's, `hq` is the agents'; neither contains the other's commands.
- The truth about the **work** is in Git; the truth about the **machine** is in HQ's database.
- The safety guarantees live in HQ, not in the Playbook or the protocol.

> [!EXAMPLE]
> **Finish Line in one line:** Task 3's Implementer works in M2's work container, asks HQ through its mailbox, and the Git keeper pushes its code to GitHub. No token ever enters the container.
