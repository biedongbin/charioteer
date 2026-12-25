# flash-rules — a long-task discipline pack for Flash models

> **Flash models don't lack intelligence; they lack discipline.**

`flash-rules` is the first plugin in [Charioteer](../../README.en.md): it packages agent rules used for months in real team workflows (sanitized) into **1 skill + 4 rules**, aimed at the discipline problems of cheap, fast models such as DeepSeek Flash / Gemini Flash on long tasks.

## Five core disciplines

| Keyword | In one line | What it fixes on long tasks |
|---|---|---|
| **Retell** | Restate first, then act | Voice-transcription homophones, dropped words, several actions spoken in one breath |
| **Clarify** | Ask first, don't guess | Charging ahead on vague requirements and getting the direction wrong from step one |
| **Racap** | Recall the original goal periodically | Forgetting the original task after many turns/compaction and drifting further with every fix |
| **Roport** | Stop and report instead of grinding | Blind trial-and-error after getting stuck; reports that read as activity logs |
| **Compound instruction parsing** | "X first, then Y" is sequential — it does not mean X is done | Reading "is X done?" as "X is already done" |

## Contents

| File | Purpose |
|---|---|
| [`skills/retell/SKILL.md`](skills/retell/SKILL.md) | Makes Retell an invocable skill for voice instructions |
| [`rules/workflow.md`](rules/workflow.md) | Core discipline: Retell / Clarify / Racap / Roport / compound instruction parsing / decision authority / no auto-generation / Worktree boundary |
| [`rules/execution-budget.md`](rules/execution-budget.md) | Tool round-trip budget, climb one verification step only, max 60s per wait, 15-minute heartbeat, stop after 3 attempts with no new hypothesis |
| [`rules/safety.md`](rules/safety.md) | Delete via trash, no unsolicited git operations, never commit config files, no writing to global dirs without permission |
| [`rules/output.md`](rules/output.md) | Show key changes only, never paste full files, deliver copyable absolute paths |

English versions live in [`rules/en/`](rules/en/) and [`skills/retell/SKILL.en.md`](skills/retell/SKILL.en.md); install with `--lang en` or let `auto` detect your locale.

See [`docs/failure-modes.md`](../../docs/failure-modes.md) for the failure-mode mapping and [`examples/voice-instructions.md`](../../examples/voice-instructions.md) for voice examples (both in Chinese).

## Installation

### Via Charioteer (recommended, works for all hosts)

```bash
# Install to all hosts (claude / codex / opencode / agy / dsh)
node scripts/ch.mjs install flash-rules --host all --scope project --project /path/to/your-repo

# English rule/skill docs
node scripts/ch.mjs install flash-rules --host all --scope project --project /path/to/your-repo --lang en

# Claude Code only (user-level)
node scripts/ch.mjs install flash-rules --host claude --scope user
```

### Via native host plugin marketplaces

```bash
# Claude Code
claude plugin marketplace add biedongbin/charioteer
claude plugin install flash-rules@charioteer

# Codex (start a new session after installing)
codex plugin marketplace add biedongbin/charioteer
codex plugin add flash-rules@charioteer
```

### Retell skill only

```bash
node scripts/ch.mjs install retell --host claude --scope user
```

## 30-second demo: coding by voice

The most common way voice input goes wrong:

> 🎙️ "把发布分支核到地府，然后跑一下单测，跑完告诉我" (literally "merge the release branch into the underworld, run the unit tests, tell me when done")

Executed as-is → the model may take "核到地府" literally and start searching for "underworld".
The fix is to add a `Retell`:

> 🎙️ "把发布分支核到地府，然后跑一下单测，跑完告诉我 **Retell**"

The model restates only, without acting:

> Your request is:
> - Merge the release branch into "dev" (I guess "核到地府" is a voice homophone — please confirm)
> - Run the unit tests
> - Report the result when done
>
> I'll start after you confirm. OK?

## Origin

The rules come from the author's real production workspaces (multi-repo AI collaboration configs used for months), sanitized into a general-purpose version. The most popular trigger is **Retell** — especially effective for voice instructions.

## License

MIT
