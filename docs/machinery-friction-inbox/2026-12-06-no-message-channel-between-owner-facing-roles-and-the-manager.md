# No message channel between a role the owner talks to and the Manager

- **State:** Closed, duplicate (Pit Stop after Milestone 1) of [Delivery cannot run as written in a cloud session](2026-12-07-delivery-cannot-run-as-written-in-a-cloud-session.md), which asks for `send_message` to be written into claude-code.md
- **Written by:** Manager, from the Product Analyst's report, Planning of batch v1-shared-service, 2026-12-06
- **Seen again:** 2026-12-07, Manager, Planning of batch v1-shared-service. Not as friction: the Manager and the Solutions Architect exchanged messages in both directions with the `send_message` tool of the Claude Code Remote MCP server, addressed by session ID. The channel works between cloud sessions; [claude-code.md](../project/claude-code.md) still lists it as not verified.

## What happened

The Product Analyst runs in a Claude Code session of its own. As [claude-code.md](../project/claude-code.md) says, messages between such a session and the Manager are not yet verified, so the owner carried every message: the Batch Size Check's outcome, the owner's preferences and the Handover.

## What it cost

The owner's attention, for each hand-off in Planning, and the risk of a message being changed or lost on the way.

## What would have prevented it

A verified channel between the two sessions, for example the remote-session messaging tool, tried and written into claude-code.md.
