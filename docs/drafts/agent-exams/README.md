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

### From the consolidation session (Proposed, 12 Dec 2026)

- **Item analysis per question:** difficulty (how many settings pass it) and discrimination (strong settings pass, weak ones fail). Flag questions that every setting fails (the question or the source is wrong) and questions that every setting passes (too easy, or answerable without the source).
- **Judge:** short answers are graded against a rubric by a different model than the examinee. Calibrate the judge first: the owner grades about 20 answers by hand, then we check that the judge agrees.
- **Each result records:** the source version (commit), the question ID, the model, the effort, the run number, the verdict and a trace link. Without the source version, results across edits mean nothing.
- **Traps score separately:** a confident wrong answer to an unanswerable question counts as "invented a fact", which is worse than a plain miss.
- **A bounded context:** the department has a published language (question set, run, verdict, admission standard). Others talk to it only in that language, which keeps it loosely coupled.

## 5. The feedback loop into the sources (Open)

- Risk (consolidation session): once a source can fail admission or an exam, someone must own acting on the fail: the author session, or the owner. Otherwise the report goes unread.

## 6. The interface (Proposed: a CLI)

## 7. Recommended tools (Proposed: don't build the runner)

- Use an established open-source eval runner and trace store. We write only the thin protocol, the admission standards and the playbooks.
- **Research result (12 Dec 2026), recommended:**
  - **Runner: Inspect AI** (MIT, UK AI Security Institute, released weekly), with **inspect_swe** to run Claude Code inside its sandbox.
  - **Traces: Inspect's own `.eval` logs.** They record every model call, tool call and judge explanation, and need no server. Add self-hosted Langfuse (MIT) only if we want cross-run dashboards later.
  - The OpenTelemetry GenAI conventions are still in development. Don't build on them yet.

  | Our need | Inspect feature |
  |---|---|
  | Matrix of models × effort | `eval-set` with `--reasoning-effort`; OpenRouter is built in |
  | 3 runs per cell | `epochs=3` |
  | Multiple choice / short answer | `multiple_choice()` + `choice()` / `model_graded_qa` with a rubric and a separate grader model |
  | Traps | A rubric or a custom scorer that rewards "the source doesn't say" |
  | No-book baseline | A task argument, e.g. `-T book=false` |
  | Results by book section | `section` in the sample's metadata, then a grouped metric |
  | Protocols and playbooks | A Docker sandbox per sample with a faked state. A fake CLI logs the commands, and a scorer checks the tool calls or the end state |
  | Key out of reach | The `target` stays on the host. It is never copied into the sandbox |

- **Question format:** keep mdbook-quiz TOML as the authoring source, and convert it to Inspect `Sample` JSONL. Trap type, rubric and section go in `metadata`.
- **Runner-up:** promptfoo (YAML only, simpler). Its sandboxing is weaker, and OpenAI agreed to buy it in March 2026.
- **Risks:**
  - It brings a Python toolchain into a TypeScript repository.
  - Inspect changes fast, so pin the versions.
  - inspect_swe's Claude Code isn't exactly stock Claude Code: check a few cases against a real headless run.
  - The judge drifts: pin it and calibrate it.
  - The matrix gets expensive.
- Caveat: some of the official docs couldn't be opened during the research. Check the exact API names before building.

## 8. Cost and timing (Open)

- The consolidation session's view: **design all of it now, build only Round 1 soon.** Round 1 needs no factory, because the teaching book's `quiz.toml` files can be converted. The `hq exam` gate, the Round 2 role exams and the Round 3 scenarios wait until after the walking skeleton, because they need HQ and real roles.
- Its tool lean, still to verify: one runner if one fits. Otherwise promptfoo for Rounds 1–2 and Inspect AI for Round 3, plus Langfuse or the OpenTelemetry GenAI conventions for traces. Claude Code's `claude plugin eval` is worth a look for the skills side.

- A rule is needed (e.g. run once per source version). We still have to decide whether version 1 of the factory needs this, or whether it is designed now and built after the walking skeleton.

## 9. Open questions

- What the admission standards require of each subject.
- What to call the whole thing (see the conversation: "harness" is proposed).
