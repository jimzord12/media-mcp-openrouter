# C.2 Git keeper

> 🏭 Component card · 🔐 the Git side · **Trusted** · chapter: [2.6.3](../02-components/06-git.md#263-the-git-keeper)

| | |
|---|---|
| **In one line** | The one trusted container that talks Git with GitHub: it keeps each product's mirror and pushes finished work from bundles |
| **Lives** | A long-running container on the Pi, from its own image |
| **Trust** | Trusted: it holds HQ's GitHub tokens |
| **Decisions** | D32, D38, D40, D47, D48, D53, D59 |

## C.2.1 Responsibility

- Keeps a bare **mirror** of each product repository, refreshed from GitHub when a container asks for `hq sync`.
- Pushes a finished Step: in a fresh repository with its own config, it checks the bundle, fetches the exact commit HQ names, checks it fast-forwards the assigned branch, and pushes it.
- Commits machine Steps' records only (Milestone Records, batch pins, the Release Report), only under `.factory/`, never on `main` (D59).

## C.2.2 Data it owns

| Data | Where |
|---|---|
| Each product's mirror | A volume on the Pi |
| HQ's GitHub tokens, one fine-grained token per repository (D39) | Files in memory (tmpfs), handed over by HQ; never on the card |

## C.2.3 Talks to

| With | Through | Direction |
|---|---|---|
| Factory HQ | Its drop folder | Bundles and fetch requests in; results out |
| GitHub | Git over HTTPS, with the repository's token | Fetch in, push out |
| Worker containers | None directly: they read its mirror, mounted read-only as `origin` | |

## C.2.4 It refuses

- Any push to `main` (D53): `main` moves only through HQ's `hq pr merge`.
- Any push that is not fast-forward: the Step gets "rebase needed" back inside its turn.
- Any push changing `.github/workflows/`: its tokens lack the Workflows permission, so GitHub refuses, reported as `failed (workflow change)` (D48).

## C.2.5 Not to confuse with

- **The mirror**, which is its data, not the keeper itself.
- **Factory HQ**, which decides *whether* to push; the keeper does the push.
