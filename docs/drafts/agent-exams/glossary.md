# Agent exams glossary (draft)

The ubiquitous language of the Agent Exams department: each word means one thing, everywhere. Terms marked *(proposed)* aren't agreed yet.

| Term | Meaning |
|---|---|
| Agent Exams | The department that examines a project's sources and agents. It is loosely coupled to the factory |
| Exam harness | The department's machinery: runs exams, grades them and keeps the traces. Modular and pluggable |
| Design Book | The knowledge-base port: documents that say what the project is, how it is designed and how it works, not how to build it. An *architecture description* in the ISO/IEC/IEEE 42010 sense |
| Build Book *(later idea)* | Documents that say how to build the project |
| Subject | What is examined: a knowledge base, an agent, a protocol or a playbook |
| Admission standard | What a subject must meet before it is examined |
| Examinee | An agent sitting an exam: one harness (e.g. Claude Code), model and effort level |
| Exam suite | A versioned set of questions or scenarios for one subject. Part of it is held out |
| Held-out set | Questions hidden from whoever edits the subject, so the subject isn't tuned to the test |
| Rubric | The marking scheme for one question: what a full, partial and wrong answer contain |
| Examiner | The department's role that writes exam suites from a subject and its open questions |
| Judge | The department's role that grades an answer against its rubric. Each Judge in a panel runs on a different model |
| Book Exam *(proposed)* | The Stage the plugin offers to a factory Playbook: Exam Writing, Exam Sitting, Verdict Review |
| Judge panel | Several judges, each a different model. Their grades merge into one verdict |
| Run | One examinee answering one question once. A cell of the matrix has several runs |
| Matrix | Examinees × effort levels × runs, plus the no-book baseline |
| No-book baseline | The exam taken without the subject. A question passed here tests nothing |
| Verdict | The graded result of a run, recorded with the subject version, question, examinee, run number and trace |
| Trace | The full record of a run: prompts, tool calls, answer and the judges' reasoning |
| Trap | A false-premise or unanswerable question. Inventing an answer scores worse than a miss |
| Port | What the harness accepts, defined by the harness |
| Adapter | The piece a client (e.g. the factory) writes to plug into a port |
