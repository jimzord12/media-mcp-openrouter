# The Northflank operator role lacked a right the owner's rule says agents have

- **State:** Open
- **Written by:** Manager, Release of batch v1-deploy-fix (v1.0.1), 2026-12-11

## What happened

The owner preferences say agents "run the migration job" on Northflank. The role behind the cloud environment's token, `media-mcp-operator`, did not hold Jobs, "Run job", so the Release Engineer's connection check answered HTTP 401 and the owner had to add the right during the Release.

## What it cost

A stop for the owner mid-Release, and a Release Candidate image close to being pruned while it waited.

## What would have prevented it

Checking each right the rule names when the token is first saved, with one harmless call per right (a read, or a run of the job with a harmless command), and writing the role's rights next to the rule.
