---
id: TASK-68
title: >-
  Machinery Improvement Order: Name the PostgreSQL 18 image mirror a cloud
  session uses when Docker Hub refuses
status: Done
assignee: []
created_date: '2026-12-11T22:30:57Z'
updated_date: '2026-12-11T22:54:23Z'
labels:
  - machinery-improvement-order
dependencies: []
ordinal: 133000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Friction Report: [docs/machinery-friction-inbox/2026-12-11-cloud-session-cannot-pull-postgres-18-from-docker-hub.md](../../docs/machinery-friction-inbox/2026-12-11-cloud-session-cannot-pull-postgres-18-from-docker-hub.md). Outcome: Fix Now, decided by the Manager on the owner's behalf (experiment package the owner approved on 11 December 2026) on 11 December 2026, made in the Pit Stop after Milestone 1 of batch v1-video-submissions (TASK-65) (line 4 of the Pit Stop log); due in this Pit Stop's Repair, before Milestone 2 (TASK-66) starts. What to change: the cloud-session mechanics name the PostgreSQL 18 image mirror that worked, mirror.gcr.io/library/postgres:18, as the way to get the image when Docker Hub refuses, so that no agent has to ask the Manager each time. Repair plans the size.
<!-- SECTION:DESCRIPTION:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Done in Repair Milestone 1 of Pit Stop 4 (TASK-84, pull request #113), approved by the Manager on 11 December 2026. Proven by Observation: its Friction Report is Watching.
<!-- SECTION:NOTES:END -->
