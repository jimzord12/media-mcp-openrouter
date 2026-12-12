# 2.3 Trust: the line that shapes everything

> 🏭 **Factory Floor**: how the factory builds and maintains projects.

Before the parts, the rule that placed them.

### The problem

The agents run code from the internet, unattended, for days.

One bad npm package, or one agent steered by text it read, could do anything its box allows.

So the design asks of every part: *if this part were hostile, what could it reach?*

![The three trust levels](../diagrams/trust.d2)

### The three levels

| Level | Means | Example |
|---|---|---|
| **Trusted** | Code we wrote and control. It holds credentials | Factory HQ, the Git keeper |
| **Untrusted** | May run anything. Holds no credential worth stealing, except its own Claude login | A work container running `pnpm install` |
| **External** | A service on the internet, reached with a scoped token (a token that allows only a few named actions) | GitHub, Vercel |

### What it means in practice

The consequence, in one line each:

- An untrusted container holds **no GitHub token, no Doppler token, no product secret**.
- So it cannot push, deploy or read a secret **by itself**. It can only *ask* HQ.
- HQ checks each request against the rules, then acts with **its own** scoped token.

### Trusted means the box, not the agent

> [!WARNING]
> **"Trusted" is about the box, not the agent.**
>
> The Manager is a careful role, but it lives in an untrusted container.
>
> The Interviewer in the same container reads the open web.
>
> So HQ treats a request from the control container as a *claim*, never as proof.

### Why not a token in each container

> [!TIP]
> **Why not just give each container a GitHub token?** It was weighed (D32).
>
> Simpler, but any package an agent installs could steal the token and push anything.
>
> Git hooks would not stop it: `git push --no-verify` skips them.

> [!EXAMPLE]
> During M2, the Implementer runs `pnpm install` in M2's work container. Say one package in it is malicious.
>
> It can read everything in that container. It finds no GitHub token, no Doppler token, and not Finish Line's database address.
>
> To push Task 3's code, the Implementer must ask HQ, and HQ checks the request before the Git keeper pushes.
