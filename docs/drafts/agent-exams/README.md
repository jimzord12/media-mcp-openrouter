# Agent exams: design draft

Started 12 Dec 2026 by the Agent exams design session, with the owner. A draft: nothing here is a rule yet.
Status of each part: **Agreed** (the owner said yes), **Proposed** (on the table), **Open** (not discussed yet).

## 1. What it is and the problem it solves (Agreed in outline)

- The factory runs on written sources: a knowledge base (the book), protocols (how agents talk, e.g. `hq`), and playbooks (what a role does in a situation). Agents act on them.
- When an agent gets something wrong, we can't tell why. The source may be wrong or unclear, or the model or effort level may be too weak, or the protocol and the playbook may disagree.
- **Agent exams examine four subjects:** the knowledge base, the agents (model × effort), the protocols, and the playbooks. Each result points at a cause.
- **It serves three purposes, all in scope:**
  1. testing the sources;
  2. choosing the model and effort level for each role;
  3. later, gating an agent before it works.
- **A department of the factory:** it sits in the same company but is loosely coupled to it, and it has standards of its own. It examines only what meets its **admission standards**. It doesn't accept whatever is thrown at it.
- **The four subjects stay separate.** There's no abstract "knowledge" entity over them. A protocol stays a protocol, and a playbook stays a playbook.
- **Modular and reproducible:** a run is defined by versioned parts. Change one part (e.g. the protocol version) and rerun. The failures show what must follow (e.g. the playbooks). Questions can be added or removed without touching anything else.

## 2. The rounds (Proposed)

| Round | Subject | Examinee gets |
|---|---|---|
| 0 | No-book baseline | The questions only. A question a model answers without the book tests nothing, so it is dropped or rewritten |
| 1 | Knowledge base | The book (or its map), no role |
| 2 | Agents in a role | Role context and scenario questions, easy to very hard |
| 3 | Protocols and playbooks | A faked state. We check what the agent *does* |

## 3. Question types (Proposed)

- Multiple choice, and short answers graded by a judge against a rubric.
- **Traps:**
  - **False premise:** the question assumes something the book contradicts.
  - **Unanswerable:** the right answer is "the source doesn't say" (e.g. gap G19). This kind tests the most common failure: inventing facts.

## 4. Grading and the matrix (Proposed)

- The matrix is models × effort levels, **3 runs per cell**, plus the no-book baseline.
- A **held-out question set**, hidden from whoever edits the source, so the source isn't tuned to the test.
- **The answer key stays out of the examinee's reach.** Inside the factory, HQ asks, grades and keeps the key (`hq exam …`).

## 5. The feedback loop into the sources (Open)

## 6. The interface (Proposed: a CLI)

## 7. Recommended tools (Proposed: don't build the runner)

- Use an established open-source eval runner and trace store. We write only the thin protocol, the admission standards and the playbooks. Research is under way.

## 8. Cost and timing (Open)

- A rule is needed (e.g. run once per source version). We still have to decide whether version 1 of the factory needs this, or whether it is designed now and built after the walking skeleton.

## 9. Open questions

- What the admission standards require of each subject.
- What to call the whole thing (see the conversation: "harness" is proposed).
