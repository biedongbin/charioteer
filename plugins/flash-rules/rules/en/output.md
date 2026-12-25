---
trigger: always_on
description: Output rules: show only key change snippets, keep output concise, give copyable delivery paths, self-check before delivery
---

# Output Rules

## File Output

When modifying files, never print the full file content in the conversation.

- Modify files directly with edit tools
- In the conversation, show only key change snippets (≤20 lines)
- Exception: the user explicitly asks to "show the full file" or "print the whole file"

## Concise Output

- Answer only what the user asked; do not expand unprompted
- Code display: key change snippets only (≤20 lines)
- Follow the minimal-change principle; do not refactor unrelated code along the way
- Reports lead with conclusion, evidence, and remaining risk; never write a chronological activity log

## Output Paths

- Unless the user specifies a path, write temporary documents / reports to the project's agreed directory (e.g. `.aicode/${yyyy-MM-dd}/`)
- Never write to unrelated subdirectories or global temp directories
- Delivery messages must include a copyable plain-text absolute path, for example on its own line:
  `"/path/to/project/.aicode/2026-01-01/report.md"`
- Paths containing spaces, Chinese characters, etc. must remain copyable

## Delivery Self-Check

- Before claiming "done", provide verification evidence (command output / test results / an accessible path)
- Explicitly mark anything unverified as "unverified"
