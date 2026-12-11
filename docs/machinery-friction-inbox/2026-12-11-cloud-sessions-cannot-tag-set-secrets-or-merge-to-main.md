# What a cloud session cannot do stops an unattended Release

- **State:** Open
- **Written by:** Manager, Release of batch v1-deploy-fix (v1.0.1), 2026-12-11

## What happened

Tried on 11 December 2026, from a cloud session, at the owner's request, to see what an unattended run would stop at:

- `git push` of a tag is cut off by the session's proxy, and every write under the GitHub API's `git/refs` is refused, so a version tag needs the owner's machine.
- Every GitHub Actions secrets path is refused, so `SMOKE_MCP_TOKEN` needs the owner.
- A merge into `main` was refused by the Manager's own auto-mode safety check, even after the owner approved it in that session. In the next batch's Manager session the same kind of merge went through.

## What it cost

Each Release needs the owner at Version Tagging, at D-1, and for some merges into `main`, so an unattended batch stops there.

## What would have prevented it

Knowing these limits in the Release phase and the project's mechanics file ([claude-code.md](../project/claude-code.md)), so that a Release plans the owner's steps into one sitting. A way to tag that a cloud session may use, such as a dispatch of a workflow that tags, could remove one stop.
