# 1.2 The factory in one minute

> 🏭 **Factory Floor**: how the factory builds and maintains projects.

**The problem.** Building a real app with AI agents still needs a senior developer watching for weeks.

The agents write code fast. A person still chooses the stack, plans, checks every result and keeps it on track.

Attention, not tokens, is what runs out.

**What the factory is.** A product that builds web apps in the JS/TS world with as little of its owner's attention as possible.

It trades ***more tokens for less attention***: extra reviews, independent tests, retries.

![The owner's touch points, from idea to a live app](diagrams/c-journey.svg)

**What the owner does.** Product decisions only: what the product does, and for whom.

- **The first sitting:** `jzf init`, an interview of about 15 questions, the Product Brief's approval, and the setup only the owner can do (accounts, logins).
- **Then the factory builds,** unattended.
- **The owner is called back** only for a **Blocker Decision**: something only the owner can decide or do.

Technical choices are not the owner's: the **golden path** (one fixed, proven stack) makes them in advance.

**The running example.** Every example in this book uses **Finish Line**, version 1's small app.

It is a side-project tracker: you sign in with GitHub, it reads your repositories, and it keeps you on *one* active project until it is finished.

> [!TIP]
> **Why trade tokens for attention?** A user who would rather spend money than hours is the buyer.
>
> Tokens are cheap and grow cheaper; the owner's evenings are not.
>
> The pitch: one-shot an app that would take a senior developer 2 to 4 weeks (chapter 1 of the design book, "Vision").
