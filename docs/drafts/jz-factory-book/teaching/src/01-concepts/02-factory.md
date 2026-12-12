# 1.2 The factory in one minute

> 🏭 **Factory Floor**: how the factory builds and maintains projects.

### The problem

Building a real app with AI agents still needs a senior developer watching for weeks.

The agents write code fast. A person still chooses the stack, plans, checks every result and keeps it on track.

Attention, not tokens, is what runs out.

## 1.2.1 What the factory is

### What it is

A product that builds web apps in the JS/TS world with as little of its owner's attention as possible.

It trades ***more tokens for less attention***: extra reviews, independent tests, retries.

### What it is not

- **Not a coding assistant you sit beside.** After the first sitting it works unattended.
- **Not a builder for any kind of software.** It builds web apps on one **golden path**: one fixed, proven set of tools that every app uses.

### Good to know

- Technical choices are not the owner's: the golden path makes them in advance.

> [!EXAMPLE]
> **Finish Line**, version 1's small app, and the example every page of this book uses.
>
> It is a side-project tracker: you sign in with GitHub, it reads your repositories, and it keeps you on *one* active project until it is finished.

## 1.2.2 What the owner does

![The owner's touch points, from idea to a live app](../diagrams/c-journey.d2)

The owner makes product decisions only: what the product does, and for whom.

| When | What the owner does | Example |
|---|---|---|
| **The first sitting** | Starts the project (`jzf init`), answers an interview of about 15 questions, approves the **Product Brief** (the one page that says what the app is), and does the setup only the owner can do (accounts, logins) | Interview topics for Finish Line: GitHub sign-in, which repositories the app may read, "only one active project" |
| **Then** | Nothing: the factory builds, unattended | Finish Line's first batch is planned, built and released |
| **When called back** | Answers a **Blocker Decision**: something only the owner can decide or do | The GitHub App's callback URL points at a preview address; only the owner can change it |

### What it is not

Technical work. The stack, the plan and the checks are the factory's; the owner never has to read the full spec ([1.4](04-work.md)).

> [!EXAMPLE]
> The owner runs `jzf init finish-line` on the factory's machine (chapter 2), answers the interview, approves Finish Line's Product Brief, and creates the accounts on the setup list. From then on, the factory builds; it calls the owner back only for a Blocker Decision.

> [!TIP]
> **Why trade tokens for attention?** A user who would rather spend money than hours is the buyer.
>
> Tokens are cheap and grow cheaper; the owner's evenings are not.
>
> The pitch: one-shot an app that would take a senior developer 2 to 4 weeks (chapter 1 of the design book, "Vision").
