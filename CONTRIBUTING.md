# 上架与贡献规则

本文件是 `charioteer` 的共享约定。向本仓库提交 skill / rule 即视为同意以下规则；`scripts/validate.mjs` 与 GitHub Actions 会机械校验可自动检查的部分。

## 1. 两种贡献物

| 类型 | 位置 | 适合场景 |
|---|---|---|
| 插件（plugin） | `plugins/<插件id>/` | 一个或多个 skill 打包分发，可附带 rules |
| 独立 skill | `skills/<skill名>/SKILL.md` | 单个 skill，不挂插件 |
| 独立规则（rule） | `rules/<规则名>.md` | 单条约定/偏好，不依赖 skill |

插件内也可以带规则：放进 `plugins/<插件id>/rules/<规则名>.md`，随插件一起安装。

## 2. 命名与目录

- **插件 id、skill 目录名、rule 名**：小写 kebab-case（`^[a-z0-9][a-z0-9-]*$`），全市场唯一（skill 名在插件间也不能重名；rule 不能与插件同名）。
- 插件目录至少包含 1 个 skill 或 1 条 rule。
- 插件目录模板：

```text
plugins/<插件id>/
├── .claude-plugin/plugin.json   # 必填：name / version / description（Claude Code 插件清单）
├── .codex-plugin/plugin.json    # 必填：同上，版本需一致；skills 指向 ./skills/（Codex）
├── plugin.json                  # 可选：Antigravity (agy) 插件清单
├── README.md                    # 推荐：用途、依赖、使用前提
├── skills/<skill>/SKILL.md      # 可带 references/ scripts/ assets/
├── skills/<skill>/SKILL.en.md   # 可选：英文版 skill（同名 skill 的翻译）
├── rules/<rule>.md              # 可选：默认规则
└── rules/en/<rule>.md           # 可选：同名规则的英文版
```

- 插件目录内**不要**放 `.DS_Store`、`node_modules`、构建产物、个人配置文件。

## 3. Skill 规范

- `skills/<skill>/SKILL.md` 顶部必须有 YAML frontmatter：

```markdown
---
name: <skill-dir-name>
description: 做什么 + 何时使用 + 何时不适用（触发条件写具体，避免误触发）
---

正文：步骤、约束、失败处理。
```

- `name` 必须等于目录名；`description` 必须非空。
- 可选英文版：同目录下放 `SKILL.en.md`（frontmatter 的 `name` 同样等于目录名，`description` 用英文）。CLI `--lang en` 时会用它覆盖安装后的 `SKILL.md`；`validate.mjs` 同样校验其 frontmatter。
- 脚本/引用放 skill 目录下的 `scripts/`、`references/`、`assets/`，用相对自身脚本的路径定位，不写死本机路径。
- 含脚本的 skill 必须在 `README.md` 写明依赖（node/python/CLI）、副作用（是否写文件、调远程接口）与失败处理。

## 4. Rule 规范

- 位置：`rules/<规则名>.md`（独立）或 `plugins/<id>/rules/<规则名>.md`。
- 可选英文版：与默认规则同目录下的 `en/<规则名>.md`（如 `rules/en/workflow.md`），必须有对应的默认规则；`validate.mjs` 校验其 frontmatter 与孤儿翻译文件。
- 顶部 frontmatter 必填 `description`；可加 `trigger: always_on`（DSH 等宿主）或 `paths`（Claude Code）。
- 一条规则只说一件事；建议短小可执行。
- 规则正文不要引用个人绝对路径（`/Users/...`、`/home/...`）。

## 5. 双宿主清单登记（插件必做）

新增/删除/改版本时，以下两处**同步**改动：

1. `.claude-plugin/marketplace.json` → `plugins[]` 追加/修改：

```json
{
  "name": "<插件id>",
  "source": "./plugins/<插件id>",
  "description": "<一句话说明>",
  "category": "workflow",
  "tags": ["charioteer"]
}
```

2. `.agents/plugins/marketplace.json` → `plugins[]` 追加/修改：

```json
{
  "name": "<插件id>",
  "source": { "source": "local", "path": "./plugins/<插件id>" },
  "policy": { "installation": "AVAILABLE", "authentication": "ON_INSTALL" },
  "keywords": ["charioteer"]
}
```

## 6. 本地校验

改完执行：

```bash
node scripts/validate.mjs     # 或 npm run validate
node scripts/ch.mjs list      # 看 catalog 是否识别
node scripts/ch.mjs install <名称> --host all --scope project --project /tmp/test
node scripts/ch.mjs install <名称> --host all --scope project --project /tmp/test --lang en
```

有 Claude Code 本机环境时还可以执行：

```bash
claude plugin validate .
```

## 7. 宿主落位（CLI 直装）

| 宿主 | skills（user / project） | rules（user / project） |
|---|---|---|
| Claude Code | `~/.claude/skills` / `<p>/.claude/skills` | `~/.claude/rules/*.md` / `<p>/.claude/rules/*.md` |
| Codex | `~/.agents/skills` / `<p>/.agents/skills` | `~/.codex/AGENTS.md` 区块 / `<p>/AGENTS.md` 区块 |
| OpenCode | `~/.config/opencode/skills` / `<p>/.opencode/skills` | `~/.config/opencode/AGENTS.md` 区块 / `<p>/AGENTS.md` 区块 |
| Antigravity (agy) | `~/.gemini/config/skills` / `<p>/.agents/skills` | `~/.gemini/config/rules/*.md` / `<p>/.agents/rules/*.md` |
| DeepSeek Harness | `~/.dsh/skills` / `<p>/.agents/skills` | `~/.dsh/AGENTS.md` 区块 / `<p>/.agents/rules/*.md` |
| 通用 agents | `~/.agents/skills` / `<p>/.agents/skills` | `~/.agents/AGENTS.md` 区块 / `<p>/AGENTS.md` 区块 |

`AGENTS.md` 区块用 `<!-- ch:rule:<name>:start -->` / `<!-- ch:rule:<name>:end -->` 包裹，重复安装原地更新；卸载时删除对应区块。

语言选择：`--lang zh|en|auto`（默认 auto：`CHARIOTEER_LANG` → `LC_ALL` → `LC_MESSAGES` → `LANG`；`zh*` → 中文，其余已设置 → 英文，均未设置 → 中文）。没有英文版的 rule/skill 会回退到默认文件。
