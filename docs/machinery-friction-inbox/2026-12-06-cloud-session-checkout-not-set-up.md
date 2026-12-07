# A cloud session's checkout is not set up for the project

- **State:** Open
- **Written by:** Manager, from the Product Analyst's report and its own session, Planning of batch v1-shared-service, 2026-12-06

## What happened

In the Claude Code cloud sessions of the Manager and the Product Analyst:

- The commit identity defaulted to an address that is not the owner's noreply address. The local setup check in [the conventions](../CONVENTIONS.md#local-setup-checks) caught it.
- The installed skills were missing.
- The Backlog.md CLI was not installed. The Product Analyst ran it as `npx backlog.md@1.57.4`; the Manager installed it with `npm i -g backlog.md`.

## What it cost

Setup work at the start of each session, and a near miss on a commit with the wrong identity.

## What would have prevented it

A setup script on the cloud environment that installs the Backlog.md CLI and restores the skills, and sets the commit identity, so that every session starts ready.
