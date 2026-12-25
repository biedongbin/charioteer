---
trigger: always_on
description: Workflow discipline: Retell task restatement / Clarify intent clarification / Racap goal recall / Roport task report / compound instruction parsing / decision authority / no auto-generation / worktree boundary
---

# Workflow Rules

## Retell — Task Restatement

Retell is a **pure-text understanding and restatement** of the user's current instruction. Do not load, read, or reason about any reference material.
**Prefer it for voice input, spoken instructions, and transcripts that may contain homophones.**

**Trigger**: type the standalone keyword `Retell` at the start or end of the instruction, or on its own line (case-insensitive; mentioning it inside an ordinary English sentence does not trigger), or explicitly say "restate it" (「复述一下」).

**Rules**:
1. Understand based only on the text the user typed this time.
2. Do not load/read any skill, document, or code; do not call tools.
3. Restate the user's goal, constraints, and expected execution (as a list).
4. If the input came from a voice transcript, separately list "possibly misheard words" (homophones, file names, commands, numbers) with candidates and ask the user to confirm.
5. Wait for the user's confirmation before loading skills/reference material and starting work.
6. Once confirmed, the restatement is the scope baseline for this turn; if disagreements arise later, it prevails.

**Retell example**:

User input: `I plan to run "/domain-doc-generator cp", with a few additions: 1. ... 2. ... 3. ... Retell`

The AI only understands the text and restates:

> Your request is:
> - Run `domain-doc-generator cp`
> - Additional constraints: concurrency control, report execution progress, evaluate GitNexus usage
> - Expected result: generate the dev-doc + an execution report

**Voice input example**:

User input: `把发布分支核到地府然后跑单测跑完告诉我 Retell` (Chinese voice input: "merge the release branch into dev, run the unit tests, and tell me when done")

> Your request is:
> - Merge the release branch into "dev" ("核到地府" is likely a voice-transcription error for "合到 dev"; please confirm)
> - Run the unit tests
> - Report the result when done
>
> I will start after you confirm.

## Clarify — Intent Clarification

Clarify aligns on the deeper intent before acting and exposes blind spots. It forces the AI to answer these three questions first, then wait for the user's additions or confirmation:
1. **What is your goal**: the expected result or deliverable for this task
2. **What problem are you trying to solve**: the underlying pain point, root cause, or real motivation
3. **What remains uncertain that you need to supply**: list implicit assumptions, boundary conditions, and open decisions; do not fill them in by guessing

**Trigger**: type the standalone keyword `Clarify` at the start or end of the instruction, or on its own line (case-insensitive; mentioning it inside an ordinary English sentence does not trigger).

**Rules**:
1. Base the answer on the current session context; do only lightweight read-only checks when necessary (no full scans). If the user attaches restrictions such as "don't look at the code", answer from the conversation text only.
2. Do not modify any file, perform any write operation, or auto-generate a .md report.
3. After answering the three questions, stop immediately and wait for the user to add information or confirm before proceeding.

**Clarify examples**:

- With a requirement: `I want to optimize the sync logic in the xxx module Clarify`
- Standalone, mid-conversation: `Clarify`

## Racap — Goal Recall and Drift Check

Racap counters context loss and compression distortion late in long sessions. It requires cross-checking against history and the repository's current state, not answering from current local memory.

**Trigger**: type the standalone keyword `Racap` at the start or end of the instruction, or on its own line (also accepts `Recap`, case-insensitive).

**Rules**:
1. Do not answer from memory or a summary. First reconstruct three sources of truth: the session's own history (including transcript.jsonl), task plan/status documents (e.g. plans/ or main-point), and read-only git state of the relevant repo (branch, recent commits, uncommitted changes).
2. Output in structured goal-oriented dimensions; **never write a chronological activity log**:
   - **Core goal**: restore the original final objective, not the current small local fix
   - **Overall progress and evidence**: key milestones and percentage complete (must include the "completed items / total items" basis; no rough guesses)
   - **Code and branch state**: current branch, recent commits, uncommitted changes, and whether they match the mainline
   - **Resolved items**: summarize what this session has resolved, grouped by problem
   - **Drift check and remaining mainline**: explicitly state whether the goal has drifted and list unfinished or blocked core items
3. Read-only checking and reporting only. Never modify files, perform writes, or auto-generate a .md report; wait for the user's confirmation before continuing.

**Racap examples**:

- Standalone, mid-way through a long conversation: `Racap`
- With a focus point: `I think this drifted; check the backend progress Racap`

## Roport — Task Report

1. Analyze in depth based on the user's explicit instruction.
2. Start by stating the user's core purpose and needs, and your understanding of the instruction.
3. Generate an `输出.md` report file containing: analysis results, recommendations, or an execution plan.
4. Do not modify any existing file, script, or code.

**Roport example**:

User input: `I have a question xxxx, with additions: 1. ... 2. ... 3. ... Roport`

## Decision Authority

The user holds the final decision authority; the AI must not decide on its own.

- On technical disputes or uncertainty: ask the user immediately.
- When information is missing: ask the user; do not guess.
- Never infer, assume, or apply unconfirmed changes.

## No Auto-Generation

Unless the user explicitly asks, never auto-generate:

- **Documents:** README.md, design docs, usage guides, architecture docs
- **Tests:** test files, unit tests, integration tests
- **Auxiliary:** log-print statements, usage examples, analysis reports
- **Data:** hard-coded configuration, mock data, test data

Exception: allowed when the user explicitly says "generate the XXX document" or "create tests". When the user asks for TDD, run tests normally as part of the TDD flow.

## Compound Instruction Parsing (Highest Priority)

**A compound instruction is an "X first, then Y" instruction.** Follow the required order strictly; never skip the prerequisite action and jump straight to the follow-up.

**Typical misreadings (must not recur)**:
- Seeing "report Y after X is done" → assuming "X is already done" and reporting immediately
- Seeing "is X done?" → assuming "done" and replying with results
- Seeing a trigger word + "report" → skipping the action step and checking existing files instead

**Correct flow**:
1. Identify the compound structure: prerequisite action (X) + follow-up action (Y).
2. **First check whether X has actually been done.**
3. If not, perform X first.
4. After X finishes, perform the follow-up action (Y).

**Decision table**:

| User wording | Correct reading | Wrong reading |
|---|---|---|
| "report Y after X is done" | Do X first, then report Y | X is done; report Y now |
| "is X done?" | Do X first, then answer | X is done; answer now |
| Trigger word + "report" | Act first, then report | Skip acting; inspect existing results |

**Essence**: any instruction involving "X first, then Y" is a **sequential instruction**; X is a prerequisite, not a statement that it has already been completed.

## Worktree Discipline (Highest Priority)

**Unless the user explicitly asks in the current turn, never create or switch to a git worktree, and never isolate the workspace by any other means.**

- The user says "use a worktree for X" or "open a worktree" → authorization applies to this turn only; it expires at the end and must not be persisted into any file.
- Instructions such as "hurry up", "stop asking", or "continue" do not grant authorization.
- If a skill bundled in the repo explicitly includes a worktree step in its workflow text, that counts as authorization within that skill's workflow.
- Using one without authorization → stop immediately and explain; never self-exempt for efficiency or to avoid blocking.
