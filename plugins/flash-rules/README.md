# flash-rules — 给 Flash 模型的长任务纪律包

[English](README.en.md) · 中文

> **Flash 模型不缺智商，缺纪律。**

`flash-rules` 是 [charioteer](../../README.md) 的第一个插件：把团队真实使用数月的 agent 规则（脱敏后）打包成 **1 个 skill + 4 条 rule**，专治 DeepSeek Flash / Gemini Flash 这类便宜、快的模型在长任务里的纪律问题。

## 五条核心纪律

| 关键词 | 一句话 | 长任务里治什么 |
|---|---|---|
| **Retell** | 先复述，再动手 | 语音转写同音字、口语省略、多个动作连说 |
| **Clarify** | 先问清，再猜 | 需求含糊时强行开工、方向从第一步就错 |
| **Racap** | 定期回溯原始目标 | 多轮/压缩后忘记最初任务、越修越偏 |
| **Roport** | 停下汇报，不硬干 | 卡住后继续瞎试、汇报写成流水账 |
| **复合指令解析** | 「先 X 后 Y」是顺序指令，不是 X 已完成 | 把「X 完成了吗？」误判成「X 已完成」 |

## 包含内容

| 文件 | 作用 |
|---|---|
| [`skills/retell/SKILL.md`](skills/retell/SKILL.md) | 把 Retell 做成可调用 skill，专治语音指令 |
| [`rules/workflow.md`](rules/workflow.md) | 核心纪律：Retell / Clarify / Racap / Roport / 复合指令解析 / 决策权 / 禁止自动生成 / Worktree 边界 |
| [`rules/execution-budget.md`](rules/execution-budget.md) | 工具往返预算、验证只爬一级、单次等待 ≤60 秒、15 分钟心跳、3 次无新假设就停 |
| [`rules/safety.md`](rules/safety.md) | 删除走回收站、不擅自动 git、不提交配置文件、不越权写全局目录 |
| [`rules/output.md`](rules/output.md) | 只展示关键变更、不贴文件全文、交付可复制的绝对路径 |

失效模式对照见 [`docs/failure-modes.md`](../../docs/failure-modes.md)；语音示例见 [`examples/voice-instructions.md`](../../examples/voice-instructions.md)。

## 安装

### 通过 charioteer（推荐，五宿主通用）

```bash
# 装到所有宿主（claude / codex / opencode / agy / dsh）
node scripts/ch.mjs install flash-rules --host all --scope project --project /path/to/your-repo

# 英文版规则/技能文档
node scripts/ch.mjs install flash-rules --host all --scope project --project /path/to/your-repo --lang en

# 只装 Claude Code（用户级）
node scripts/ch.mjs install flash-rules --host claude --scope user
```

语言：默认中文原文；英文版位于 [`rules/en/`](rules/en/) 与 [`skills/retell/SKILL.en.md`](skills/retell/SKILL.en.md)，用 `--lang en` 或 `auto`（按 `CHARIOTEER_LANG` / `LANG` 识别）安装。

### 通过宿主原生插件市场

```bash
# Claude Code
claude plugin marketplace add biedongbin/charioteer
claude plugin install flash-rules@charioteer

# Codex（安装后开新会话）
codex plugin marketplace add biedongbin/charioteer
codex plugin add flash-rules@charioteer
```

### 只装 Retell skill

```bash
node scripts/ch.mjs install retell --host claude --scope user
```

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
>
> 确认后我再开始。对吗？

## 来源

规则来自作者团队的真实生产工作区（多仓库 AI 协作配置，已使用数月），脱敏后整理为通用版本。最受欢迎的触发词是 **Retell**——对语音指令尤其有效。

## License

MIT
