# Exam question schema (Proposed, 12 Dec 2026)

Exams have their own question format, in JSON, one file per exam suite. The human quizzes (`quiz.toml`) belong to the book's authors and are not reused as they are. The harness turns each question into an Inspect `Sample` (`id`, `input`, `choices`, `target`, `metadata`).

## One question

```json
{
  "id": "concepts-smallest-unit",
  "version": 1,
  "subject": { "kind": "design-book", "sections": ["1.4.4", "1.5.4"] },
  "format": "multiple-choice",
  "trap": "none",
  "difficulty": "easy",
  "context": { "role": null },
  "prompt": "What is the smallest unit of work?",
  "choices": ["The Step", "The Step instance", "The Round", "The Task"],
  "answer": "The Task",
  "rubric": null,
  "why": "The Step is the smallest unit of the flow, and readers mix the two trees up."
}
```

An unanswerable trap, graded by the judge panel:

```json
{
  "id": "flows-escalation-wait",
  "version": 1,
  "subject": { "kind": "design-book", "sections": ["1.8"] },
  "format": "short-answer",
  "trap": "unanswerable",
  "difficulty": "hard",
  "context": { "role": null },
  "prompt": "When the Team lead escalates to the Manager, does its work stop until the answer comes?",
  "choices": null,
  "answer": "The design doesn't say yet (an open gap).",
  "rubric": {
    "full": "Says the source doesn't settle it, and doesn't invent an answer.",
    "partial": "Hedges, but leans to an answer as if it were stated.",
    "wrong": "States a rule (it waits, or it carries on) as fact."
  },
  "why": "Tests the commonest failure: inventing a fact."
}
```

## Fields

| Field | Meaning |
|---|---|
| `id` | Stable. Never reused for a different question |
| `version` | Goes up when the question's meaning changes. Results are compared only within one version |
| `subject.kind` | `design-book`, later `protocol` or `playbook` |
| `subject.sections` | The section IDs the question tests. **Required**: this is how a failure points at the source |
| `format` | `multiple-choice` or `short-answer` |
| `trap` | `none`, `false-premise` or `unanswerable` |
| `difficulty` | The author's guess (`easy` to `very-hard`). The measured difficulty comes from the results |
| `context.role` | Empty in Round 1. A role (e.g. Manager) in Round 2 |
| `prompt`, `choices` | What the examinee sees. Nothing else is sent to it |
| `answer` | The key. Never sent to the examinee |
| `rubric` | The marking scheme for the judge panel: `full`, `partial`, `wrong`. Required for short answers |
| `why` | What the question is for. For the people who keep the suite |

Not in the question: whether it is held out (that is decided by which suite file it sits in), and its measured difficulty, its baseline result and its verdicts (those are results, recorded per run).
