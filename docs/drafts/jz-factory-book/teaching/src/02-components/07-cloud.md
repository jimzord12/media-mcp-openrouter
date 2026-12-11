# 2.7 ☁️ The cloud: services the factory uses

> 🏭 **Factory Floor**: how the factory builds and maintains projects.

### The problem

Some jobs the Pi should not do by itself: keep secrets safe, host the live products, reach the owner's phone, and notice when the Pi itself goes quiet.

For those, the factory uses services on the internet. Only HQ talks to them.

![The cloud services](diagrams/cloud.svg)

### The five services

| Component | Its job | Who talks to it | Example |
|---|---|---|---|
| **Doppler** | The vault for the factory's *own* secrets: HQ's GitHub tokens, its Vercel token, Pushover's keys, the dead-man address, the headless token | HQ only, read-only, cached 24 hours | A token expires; the owner replaces it in Doppler from the phone |
| **Vercel + Neon** | Host and database of the *products*. Each product's secrets live in its own Vercel project | Vercel's Git integration deploys `main`; HQ watches deploys and checks secrets by name | Finish Line's database URL lives in its Vercel project, never in a container |
| **Pushover** | Notifications to the owner's phone. Two kinds: "needs you" and "it's live" | HQ | "Finish Line needs you: 1 decision" |
| **Tailscale** | The private network between the owner's devices and the Pi. Its *Serve* feature adds the caller's identity to each request | The owner's phone, the Pi | The owner opens Pulse on a walk, on mobile data |
| **Dead-man check** | An outside heartbeat service. If HQ goes quiet for 30 minutes, *it* alerts the owner | HQ pings it every 5 minutes | A power cut: the Pi never comes back, and the owner still hears about it |

### What it is not

> [!WARNING]
> **Watch out: two kinds of secret, two homes** (D35, narrowed by D40).
>
> The **factory's** secrets are in Doppler. Each **product's** secrets are in its Vercel project.
>
> Neither kind ever enters a worker container.

### Good to know

> [!TIP]
> **Why a dead-man check?** Every notice comes from HQ. A dead HQ is silent, and silence looks like progress.

> [!EXAMPLE]
> An agent raises a Blocker: the GitHub App's callback address points at a preview address, and only the owner can change it.
>
> HQ sends a Pushover alert: "Finish Line needs you: 1 decision". The owner opens Needs you in the Web App, over Tailscale, and answers.
