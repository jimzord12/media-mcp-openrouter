# C.3 The mailbox

> 🏭 Component card · 📦 the containers · **Boundary** (written by an untrusted container, read by trusted HQ) · chapter: [2.5.6](../02-components/05-containers.md#256-the-mailbox)

| | |
|---|---|
| **In one line** | Each container's only door to HQ: two shared folders, one for requests, one for replies |
| **Lives** | Host folders, mounted into one container as `/exchange/out` (read and write) and `/exchange/in` (read-only) |
| **Trust** | `out/` is untrusted input; `in/` is written by HQ only |
| **Decisions** | D31, D40, D47 |

## C.3.1 Responsibility

- Carries every `hq` request from one container to HQ, and HQ's reply back.
- Tells HQ **who** is asking: the folder belongs to exactly one container.
- Survives an HQ restart: requests wait on disk.

## C.3.2 Data it holds

| Folder | Holds | Written by |
|---|---|---|
| `out/tmp/` | A request being written | `hq` |
| `out/requests/` | Finished requests (moved here by an atomic rename) | `hq` |
| `out/` | A Step's bundle, size-capped | `hq step finish` |
| `in/` | Replies | HQ only |

## C.3.3 How a request travels

1. `hq` writes the request into `out/tmp/`, then renames it into `out/requests/`.
2. HQ scans every folder when it starts, then polls each second.
3. HQ checks and acts. A request ID already handled gets its old reply again (idempotency).
4. HQ writes the reply into `in/`.
5. `hq` polls `in/` every 200 ms, for at most two minutes.

## C.3.4 HQ reads it as hostile input

- No links followed, no blocking; regular files only.
- A size cap per request; a capped number of files per poll.
- Request IDs match `[A-Za-z0-9-]{1,64}`; HQ never builds a path from request content.
- A schema check before anything else; raw content is never echoed back.

## C.3.5 Not to confuse with

- **The host socket**, the owner's door to HQ, used by `jzf`.
- **The drop folder**, HQ's hand-over point to the Git keeper.
