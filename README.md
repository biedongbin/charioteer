<h1 align="center">Charioteer</h1>

<p align="center"><b>御</b> · 个人 AI Agent 插件市场 · skills / rules / plugins 的统一分发</p>

<p align="center">
  <img src="https://img.shields.io/badge/hosts-Claude%20Code%20%7C%20Codex%20%7C%20OpenCode%20%7C%20Antigravity%20%7C%20DSH-blue" alt="hosts">
  <img src="https://img.shields.io/badge/license-MIT-green" alt="license">
</p>

> 没有服务端、没有门户：**Git 仓库 + 双宿主官方市场清单 + 一个零依赖 CLI**。
> 一份 skill / rule 写一次，装到 Claude Code、Codex、OpenCode、Antigravity (agy)、DeepSeek Harness (DSH)。
>
> 名字取自「御」：御者（Charioteer）握缰驭马——规则是缰绳，模型是马，御者是理性。

## 当前上架

| 名称 | 类型 | 内容 |
|---|---|---|
| [`flash-rules`](plugins/flash-rules/README.md) | 插件（plugin） | 给 Flash 模型的长任务纪律包：`retell` skill + 4 条规则（`workflow`、`execution-budget`、`safety`、`output`） |

## 宿主兼容矩阵

| 能力 | Claude Code | Codex | OpenCode | Antigravity (agy) | DeepSeek Harness |
|---|---|---|---|---|---|
| 官方插件市场 | `.claude-plugin/marketplace.json`<br>`claude plugin marketplace add` | `.agents/plugins/marketplace.json`<br>`codex plugin marketplace add` | — | `plugins/<name>/plugin.json` | — |
| skills（用户级） | `~/.claude/skills` | `~/.agents/skills` | `~/.config/opencode/skills` | `~/.gemini/config/skills` | `~/.dsh/skills` |
| skills（项目级） | `<p>/.claude/skills` | `<p>/.agents/skills` | `<p>/.opencode/skills` | `<p>/.agents/skills` | `<p>/.agents/skills` |
| rules（用户级） | `~/.claude/rules/*.md` | `~/.codex/AGENTS.md` 区块 | `~/.config/opencode/AGENTS.md` 区块 | `~/.gemini/config/rules/*.md` | `~/.dsh/AGENTS.md` 区块 |
| rules（项目级） | `<p>/.claude/rules/*.md` | `<p>/AGENTS.md` 区块 | `<p>/AGENTS.md` 区块 | `<p>/.agents/rules/*.md` | `<p>/.agents/rules/*.md` |

> 另有通用宿主 `agents`：`~/.agents/skills` 或 `<p>/.agents/skills` + `AGENTS.md` 区块，覆盖所有读取 `.agents/` 与 `AGENTS.md` 的 agent。

## 快速开始

### 方式一：宿主原生插件市场（Claude Code / Codex）

```bash
# Claude Code
claude plugin marketplace add biedongbin/charioteer
claude plugin install flash-rules@charioteer

# Codex（安装后开新会话）
codex plugin marketplace add biedongbin/charioteer
codex plugin add flash-rules@charioteer
```

### 方式二：CLI 直装（全部宿主，skills + rules）

```bash
git clone https://github.com/biedongbin/charioteer.git
cd charioteer
node scripts/ch.mjs list

# 装到所有宿主（claude / codex / opencode / agy / dsh）
node scripts/ch.mjs install flash-rules --host all --scope project --project /path/to/your-repo

# 只装 Claude Code（用户级）
node scripts/ch.mjs install flash-rules --host claude --scope user

# 只装某个 skill 或单条 rule
node scripts/ch.mjs install retell --host claude --scope user
node scripts/ch.mjs install workflow --host codex --scope project --project .

# 卸载
node scripts/ch.mjs uninstall flash-rules --host all --scope project --project /path/to/your-repo
```

CLI 行为：skills 复制目录；rules 在 Claude / AGY 写入 `rules/<name>.md`，在 Codex / OpenCode / DSH 写入 `AGENTS.md` 的托管区块（`<!-- ch:rule:<name>:start -->`），重复安装原地更新。

可选参数：`--force`（覆盖已存在文件，旧文件备份为 `*.bak-<时间戳>`）、`info <名称>`、`--json`。

## 为什么做这个

个人和团队的 AI 配置越攒越多：一堆 skill、一堆 rule，散落在 `.claude/`、`.agents/`、`AGENTS.md` 里，换一个 agent 就要重新拷一遍。`charioteer` 把它们收敛成一个 Git 仓库：

- **写一次，处处可装**：同一份 skill 目录 / rule 文件，按宿主约定落到对应位置。
- **原生市场兼容**：Claude Code 与 Codex 可以直接用官方插件市场命令安装。
- **可校验**：`node scripts/validate.mjs`（CI 自动跑）机械检查清单、清单一致性、frontmatter、命名冲突、个人路径泄露。
- **可扩展**：新增宿主只需在 CLI 的 `hostTarget()` 里加一个映射。

## 如何上架新的 skill / rule

见 [CONTRIBUTING.md](CONTRIBUTING.md)。概要：

- 插件：`plugins/<id>/` + 双宿主 `plugin.json` + `skills/` / `rules/`，并登记到两个 `marketplace.json`
- 独立 skill：`skills/<name>/SKILL.md`
- 独立 rule：`rules/<name>.md`

## Roadmap

- [ ] 支持 Cursor（`.cursor/rules/*.mdc`）与 Gemini CLI
- [ ] 规则/插件版本与更新提示（`ch outdated` / `ch update`）
- [ ] 在线目录页（GitHub Pages，自动从 catalog 生成）
- [ ] 上架更多个人 skill：`deep-audit`、`skill-health` 等

## Flash Rules 文档

- [flash-rules 插件说明](plugins/flash-rules/README.md)
- [长任务失效模式 → 规则对照](docs/failure-modes.md)
- [语音指令示例](examples/voice-instructions.md)

## License

MIT
