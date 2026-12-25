<h1 align="center">Charioteer</h1>

<p align="center"><b>御 (Yù)</b> · a personal AI Agent plugin marketplace · unified distribution for skills / rules / plugins</p>

<p align="center"><a href="README.md">中文</a> · English</p>

<p align="center">
  <img src="https://img.shields.io/badge/hosts-Claude%20Code%20%7C%20Codex%20%7C%20OpenCode%20%7C%20Antigravity%20%7C%20DSH-blue" alt="hosts">
  <img src="https://img.shields.io/badge/license-MIT-green" alt="license">
</p>

> No server, no portal: **a Git repository + official marketplace manifests for two hosts + a zero-dependency CLI**.
> Write a skill / rule once; install it into Claude Code, Codex, OpenCode, Antigravity (agy), and DeepSeek Harness (DSH).
>
> The name comes from 御 (yù, "to drive / steer"): the Charioteer holds the reins and drives the horses — the rules are the reins, the model is the horse, and the charioteer is reason.

## Available now

| Name | Type | Contents |
|---|---|---|
| [`flash-rules`](plugins/flash-rules/README.en.md) | Plugin | Long-task discipline pack for Flash models: the `retell` skill + 4 rules (`workflow`, `execution-budget`, `safety`, `output`) |

## Host compatibility matrix

| Capability | Claude Code | Codex | OpenCode | Antigravity (agy) | DeepSeek Harness |
|---|---|---|---|---|---|
| Official plugin marketplace | `.claude-plugin/marketplace.json`<br>`claude plugin marketplace add` | `.agents/plugins/marketplace.json`<br>`codex plugin marketplace add` | — | `plugins/<name>/plugin.json` | — |
| skills (user-level) | `~/.claude/skills` | `~/.agents/skills` | `~/.config/opencode/skills` | `~/.gemini/config/skills` | `~/.dsh/skills` |
| skills (project-level) | `<p>/.claude/skills` | `<p>/.agents/skills` | `<p>/.opencode/skills` | `<p>/.agents/skills` | `<p>/.agents/skills` |
| rules (user-level) | `~/.claude/rules/*.md` | `~/.codex/AGENTS.md` block | `~/.config/opencode/AGENTS.md` block | `~/.gemini/config/rules/*.md` | `~/.dsh/AGENTS.md` block |
| rules (project-level) | `<p>/.claude/rules/*.md` | `<p>/AGENTS.md` block | `<p>/AGENTS.md` block | `<p>/.agents/rules/*.md` | `<p>/.agents/rules/*.md` |

> There is also a generic host `agents`: `~/.agents/skills` or `<p>/.agents/skills` + an `AGENTS.md` block, covering any agent that reads `.agents/` and `AGENTS.md`.

## Quick start

### Option 1: native host plugin marketplaces (Claude Code / Codex)

```bash
# Claude Code
claude plugin marketplace add biedongbin/charioteer
claude plugin install flash-rules@charioteer

# Codex (start a new session after installing)
codex plugin marketplace add biedongbin/charioteer
codex plugin add flash-rules@charioteer
```

> A native plugin install loads the plugin's `retell` skill; install the 4 rules with the CLI below (the CLI writes `rules/` or an `AGENTS.md` block depending on the host).

### Option 2: direct CLI install (all hosts, skills + rules)

```bash
git clone https://github.com/biedongbin/charioteer.git
cd charioteer
node scripts/ch.mjs list

# Install to all hosts (claude / codex / opencode / agy / dsh)
node scripts/ch.mjs install flash-rules --host all --scope project --project /path/to/your-repo

# Choose the rule/skill document language: zh | en | auto (auto by default: detected from CHARIOTEER_LANG / LANG)
node scripts/ch.mjs install flash-rules --host all --scope project --project /path/to/your-repo --lang en

# Claude Code only (user-level)
node scripts/ch.mjs install flash-rules --host claude --scope user

# Install a single skill or rule
node scripts/ch.mjs install retell --host claude --scope user
node scripts/ch.mjs install workflow --host codex --scope project --project .

# Uninstall
node scripts/ch.mjs uninstall flash-rules --host all --scope project --project /path/to/your-repo
```

CLI behavior: skills are copied as directories (`--lang en` renders the English `SKILL.md` from `SKILL.en.md`); rules are picked by `--lang` from the Chinese original or `rules/en/<name>.md`; rules are written to `rules/<name>.md` for Claude / AGY and to a managed block in `AGENTS.md` for Codex / OpenCode / DSH (`<!-- ch:rule:<name>:start -->`), updated in place on reinstall.

Language rules: `--lang auto` (default) reads `CHARIOTEER_LANG` → `LC_ALL` → `LC_MESSAGES` → `LANG` in order; `zh*` selects Chinese, any other non-empty value selects English, and nothing set falls back to Chinese. Switching the language of file-based rules requires `--force` on reinstall.

Other options: `--force` (overwrite existing files, old files are backed up to `*.bak-<timestamp>`), `info <name>`, `--json`.

## Why this exists

Personal and team AI configuration keeps piling up: skills and rules scattered across `.claude/`, `.agents/`, and `AGENTS.md`, copied again every time you switch agents. `charioteer` converges them into one Git repository:

- **Write once, install anywhere**: the same skill directory / rule file lands in the right place per host convention.
- **Bilingual zh/en**: a rule can ship `rules/en/<name>.md` and a skill can ship `SKILL.en.md`; pick with `--lang en` or auto-detect via `CHARIOTEER_LANG` / `LANG` (falls back to Chinese).
- **Native marketplace compatible**: Claude Code and Codex can install through their official plugin marketplace commands.
- **Validated**: `node scripts/validate.mjs` (also run in CI) mechanically checks manifests, manifest consistency, frontmatter, name conflicts, and personal-path leaks.
- **Extensible**: adding a host is one mapping in the CLI's `hostTarget()`.

## How to publish a new skill / rule

See [CONTRIBUTING.md](CONTRIBUTING.md) (Chinese). Summary:

- Plugin: `plugins/<id>/` + both host `plugin.json` files + `skills/` / `rules/`, registered in both `marketplace.json` files
- Standalone skill: `skills/<name>/SKILL.md`
- Standalone rule: `rules/<name>.md`
- Optional English version: `rules/en/<name>.md`, `skills/<name>/SKILL.en.md` (same file name as the default)

## Roadmap

- [ ] Support Cursor (`.cursor/rules/*.mdc`) and Gemini CLI
- [ ] Rule/plugin versions and update hints (`ch outdated` / `ch update`)
- [ ] Online catalog page (GitHub Pages, generated from the catalog)
- [ ] Publish more personal skills: `deep-audit`, `skill-health`, etc.

## Flash Rules docs

- [flash-rules plugin guide](plugins/flash-rules/README.en.md) ([中文](plugins/flash-rules/README.md))
- [Long-task failure modes → rule mapping](docs/failure-modes.md) (Chinese)
- [Voice instruction examples](examples/voice-instructions.md) (Chinese)

## License

MIT
