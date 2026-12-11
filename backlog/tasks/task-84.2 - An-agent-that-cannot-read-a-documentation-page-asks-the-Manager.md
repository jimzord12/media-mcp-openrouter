---
id: TASK-84.2
title: An agent that cannot read a documentation page asks the Manager
status: To Do
assignee: []
created_date: '2026-12-11T22:40:32Z'
labels: []
dependencies: []
parent_task_id: TASK-84
ordinal: 151000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Order TASK-73. File: docs/project/claude-code.md ("The cloud environment", its last paragraph, and "What auto mode refuses"). One principle: a page the session's network cannot reach is read by the one session that can reach it, the Manager, never by a way around the network.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The mechanics say that an agent in a cloud session that cannot read a documentation page, by the session's network or by a web-fetch agent, asks the Manager for it, one level at a time, naming the page and what it needs from it, and never works around the network. Proof: the place in the file; Proven by Observation (plan)
- [ ] #2 They say that the Manager reads the page through its web-scraping connector (Supadata), which fetches from outside the session's network and sends no key, and answers with a quote from the page. Proof: the place in the file
- [ ] #3 The two lines that today send a page on a host not listed to a web-fetch agent ("The cloud environment" and "What auto mode refuses") agree with it: the web-fetch agent first, the Manager when it fails. Proof: the places in the file
<!-- AC:END -->
