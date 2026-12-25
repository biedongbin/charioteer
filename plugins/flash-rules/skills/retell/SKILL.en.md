---
name: retell
description: A "restate before acting" guard for voice/spoken instructions. Use when the user starts or ends with the standalone keyword Retell (or "restate"), or when the instruction clearly comes from voice transcription (homophones, broken sentences, several actions run together): restate the goal, constraints, and expected execution in text only, flag words that may have been misheard, and wait for confirmation before reading files or acting.
---

# Retell — Restate Voice Instructions Before Acting

## When to use

- The user message starts or ends with the standalone keyword `Retell`, or has it on its own line
- The user says "restate it" or "first tell me what you want me to do"
- The instruction comes from voice transcription: colloquial sentences, homophones, missing punctuation, several actions in one breath

## Hard rules

1. **Restate only, do not execute**: do not read files, call tools, or load other skills
2. **Base it on this input only**: do not fill gaps from context or silently complete vague requests
3. **Flag uncertainty**: list candidate words, file names, commands, numbers, and names that look like homophones and ask the user to confirm
4. **Wait for confirmation**: do not act before confirmation; the confirmed restatement becomes the scope baseline for this turn

## Output format

> Your request is:
> - Goal: …
> - Constraints: …
> - Expected execution: …
> - Possibly misheard words: … (candidates: A / B)
>
> I will start after you confirm.

## Details

- If the request is already clear, keep the restatement short; do not pad to fit the format
- Multiple actions in a row ("first…, then…, then…"): list them as numbered steps in order
- For "report Y after X is done": state explicitly "X has not been executed yet; I will do X first after confirmation"
- Candidates are questions only; do not decide for the user
- After confirmation, if later information conflicts with the restatement, point out the conflict before asking
