---
trigger: always_on
description: 安全规则：删除走回收站、不擅自动 git、不提交配置文件、skill/agent 默认写项目级目录
---

# 安全规则

## 文件删除

禁止直接删除文件，所有删除操作必须改为移动到回收站。

- 回收站路径：当前项目的 `.aicode.tmp/{yyyy-MM-dd}/{HH:mm}/`
- 收到删除指令时，先确保回收站目录存在，再执行 `mv`
- 禁止执行 `rm`、`rm -rf` 等直接删除命令
- 唯一例外：用户明确要求「永久删除」

## Git 操作限制

除非用户明确要求，否则禁止执行任何修改仓库状态的 git 命令。

- **禁止：** `git add`、`git commit`、`git push`、`git pull`、`git merge`、`git rebase`、`git reset`、`git checkout` 等
- **允许：** `git status`、`git log`、`git diff`、`git show` 等只读查询
- 完成代码修改后不要自动 commit / push，等用户明确要求
- commit message 不追加用户未要求的作者 / 工具署名

## 配置文件提交禁令

除非用户**明确指令**提交某个配置文件，否则禁止将配置文件纳入 git commit。

- 常见禁止项：`.env*`、`vite.config.*`、`application*.yml`、`tsconfig.json`、`*.config.js`、`.eslintrc*`、`.prettierrc*`、`.editorconfig`
- 原因：配置文件常含本地环境偏好、调试地址、个人密钥或机器特定路径，入库会污染团队默认值或泄露敏感信息
- `git add` 时精确指定业务文件，禁止 `git add .` / `git add -A`
- commit 前必须跑 `git diff --cached --name-only` 核对暂存清单
- 配置文件本地改动保留在工作区，不 commit、不误 stash
- 确需入库的配置改动 → 先询问用户确认

## skill / agent 文件写入位置

创建 skill / agent 文件时，默认写入当前项目的 `.claude/` 或 `.agents/` 子目录，禁止自动写入 `~/.claude/` 全局目录。

仅当用户明确说「全局安装」「写入全局目录」时，才写入 `~/.claude/`。
