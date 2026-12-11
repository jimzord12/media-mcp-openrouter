---
id: TASK-84.2
title: An agent that cannot read a documentation page asks the Manager
status: To Do
assignee: []
created_date: '2026-12-11T22:40:32Z'
updated_date: '2026-12-11T22:43:36Z'
labels: []
dependencies: []
parent_task_id: TASK-84
ordinal: 151000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Order TASK-73. File: docs/project/claude-code.md ("The cloud environment", its last paragraph, and "What auto mode refuses"). One principle: a blocked page is read through a tool that fetches from outside the session's network, never around it. Criteria 1 to 3 are as the Manager corrected them in Task Examination, on 11 December 2026.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The mechanics say that an agent in a cloud session that cannot read a documentation page, through the session's network or a web-fetch agent, uses the web-scraping connector (Supadata) when its session lists it, records the URL and the quote, and never works around the network. Proof: the place in the file; Proven by Observation (plan)
- [ ] #2 They say that an agent whose session lacks the connector asks the Manager, one level at a time, naming the page and what it needs, and that the Manager reads the page through the connector and answers with a quote. Proof: the place in the file
- [ ] #3 The two lines that today send a page on a host not listed to a web-fetch agent ("The cloud environment" and "What auto mode refuses") agree with it: the web-fetch agent first, then the connector, then the Manager. Proof: the places in the file
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Task Check: the Team lead read the diff against order TASK-73 and the criteria the Manager set. The rule is in docs/project/claude-code.md, "The cloud environment", the two paragraphs on the network; "What auto mode refuses" points to it. check-links: all resolve. Implementer: 28,841 tokens, 5 tool calls, 30 s.
<!-- SECTION:NOTES:END -->
