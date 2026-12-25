<h1 align="center">flash-rules</h1>

<p align="center"><b>给 Flash 模型的长任务纪律包</b><br/>
Long-horizon discipline rules for flash-class coding agents</p>

<p align="center">
  <img src="https://img.shields.io/badge/for-DeepSeek%20Flash%20%7C%20Gemini%20Flash%20%7C%20mini%20models-blue" alt="for flash models">
  <img src="https://img.shields.io/badge/license-MIT-green" alt="MIT">
  <img src="https://img.shields.io/badge/works%20with-Claude%20Code%20%7C%20DSH%20%7C%20Codex%20%7C%20AGENTS.md-orange" alt="works with">
</p>

> **Flash 模型不缺智商，缺纪律。**
>
> 便宜、快的模型单步能力已经够用，长任务却常坏在纪律上：上下文一压缩就忘了原始目标；把「X 完成之后汇报 Y」当成 X 已完成；语音转写出现同音字也照做不误；修完一个 bug 还在反复验证停不下来。
>
> `flash-rules` 把这些口头默契变成可触发的流程——让 DeepSeek Flash / Gemini Flash 这类模型在长任务里**不跑偏、不偷懒、不越权**。

## 五条核心纪律

| 关键词 | 一句话 | 长任务里治什么 |
|---|---|---|
| **Retell** | 先复述，再动手 | 语音转写同音字、口语省略、多个动作连说 |
| **Clarify** | 先问清，再猜 | 需求含糊时强行开工、方向从第一步就错 |
| **Racap** | 定期回溯原始目标 | 多轮/压缩后忘记最初任务、越修越偏 |
| **Roport** | 停下汇报，不硬干 | 卡住后继续瞎试、汇报写成流水账 |
| **复合指令解析** | 「先 X 后 Y」是顺序指令，不是 X 已完成 | 把「X 完成了吗？」误判成「X 已完成」 |

## 为什么是「规则」而不是 prompt

规则文件会被 agent 自动加载，用户只需说一个**触发词**（如 `Retell`、`Racap`），模型就切换到确定的执行流程。不依赖模型记性，也不依赖用户每次重复长提示词。

## 里面有什么

| 文件 | 作用 |
|---|---|
| [`rules/workflow.md`](rules/workflow.md) | 核心纪律：Retell / Clarify / Racap / Roport / 复合指令解析 / 决策权 / 禁止自动生成 |
| [`rules/execution-budget.md`](rules/execution-budget.md) | 工具往返预算、验证只爬一级、单次等待 ≤60 秒、超过 15 分钟必须心跳、同一症状 3 次无新假设就停 |
| [`rules/safety.md`](rules/safety.md) | 删除走回收站、不擅自动 git、不提交配置文件、不越权写全局目录 |
| [`rules/output.md`](rules/output.md) | 只展示关键变更、不贴文件全文、交付可复制的绝对路径 |
| [`skills/retell/SKILL.md`](skills/retell/SKILL.md) | 把 Retell 做成可调用的 skill，专治语音指令 |
| [`docs/failure-modes.md`](docs/failure-modes.md) | 长任务失效模式 → 对应规则的对照 |
| [`examples/voice-instructions.md`](examples/voice-instructions.md) | 语音指令示例（同音字、连说、复合指令） |

## 安装

安装脚本无第三方依赖，纯 bash：

```bash
# Claude Code · 用户级（~/.claude/rules/）
./install.sh --target claude --scope user

# Claude Code · 项目级（<project>/.claude/rules/）
./install.sh --target claude --scope project --dir /path/to/project

# DeepSeek Harness · 项目级（<project>/.agents/rules/）
./install.sh --target dsh --scope project --dir /path/to/project

# 任意读取 AGENTS.md 的 agent（Codex / Cursor / 其他）· 追加到 AGENTS.md
./install.sh --target agents --scope project --dir /path/to/project

# 顺带安装 Retell skill
./install.sh --target claude --scope user --with-skill
```

手动安装：把 `rules/` 下的 `.md` 复制到对应目录即可。

> 在 DeepSeek Harness 里复用 Claude 配置：配合 [dsh-claude-compat](https://github.com/biedongbin/dsh-claude-compat) 可直接读取 `~/.claude/rules/`。

## 30 秒上手：语音写代码

语音输入最常见的坏法：

> 🎙️ 「把发布分支核到地府，然后跑一下单测，跑完告诉我」

直接执行 → 模型可能把「核到地府」当字面意思，开始搜索「地府」。
正确姿势是加一个 `Retell`：

> 🎙️ 「把发布分支核到地府，然后跑一下单测，跑完告诉我 **Retell**」

模型只复述、不动手：

> 你的要求是：
> - 把发布分支「合到 dev」（我猜「核到地府」是语音同音字，请确认）
> - 跑单元测试
> - 跑完汇报结果
> 确认后我再开始。对吗？

更多例子见 [examples/voice-instructions.md](examples/voice-instructions.md)。

## 推荐组合

- **Flash 模型跑长任务**：加载 `workflow.md` + `execution-budget.md` 即可。
- **语音输入**：额外安装 `skills/retell`，或在指令里说 `Retell`。
- **多 agent / 子代理**：配合 `workflow.md` 的「决策权」「禁止自动生成」边界，减少越权。

## 来源

规则来自作者团队的真实生产工作区（多仓库 AI 协作配置，已使用数月），脱敏后整理为通用版本。最受欢迎的触发词是 **Retell**——对语音指令尤其有效。

## English

Long-horizon discipline rules for flash-class coding agents (DeepSeek Flash, Gemini Flash, mini models): **Retell** (restate voice instructions before acting), **Clarify**, **Racap** (re-anchor on the original goal), **Roport**, and compound-instruction parsing. Install into Claude Code, DeepSeek Harness, or any `AGENTS.md`-reading agent.

## License

MIT
