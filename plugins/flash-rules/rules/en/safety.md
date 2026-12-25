---
trigger: always_on
description: Safety rules: delete via trash, no unsolicited git operations, never commit config files, skills/agents go to project-level directories by default
---

# Safety Rules

## File Deletion

Never delete files directly. Every deletion must move the file to the trash instead.

- Trash path: `.aicode.tmp/{yyyy-MM-dd}/{HH:mm}/` in the current project
- On a delete request, ensure the trash directory exists first, then run `mv`
- Never run `rm`, `rm -rf`, or any other direct deletion command
- The only exception: the user explicitly asks for "permanent deletion"

## Git Operation Restrictions

Never run any git command that changes repository state unless the user explicitly asks.

- **Forbidden:** `git add`, `git commit`, `git push`, `git pull`, `git merge`, `git rebase`, `git reset`, `git checkout`, etc.
- **Allowed:** read-only queries such as `git status`, `git log`, `git diff`, `git show`
- Do not auto-commit/push after code changes; wait for an explicit user request
- Do not add author/tool attribution lines the user did not request to commit messages

## Config File Commit Ban

Unless the user **explicitly instructs** committing a particular config file, never include config files in a git commit.

- Common forbidden items: `.env*`, `vite.config.*`, `application*.yml`, `tsconfig.json`, `*.config.js`, `.eslintrc*`, `.prettierrc*`, `.editorconfig`
- Reason: config files often contain local environment preferences, debug addresses, personal keys, or machine-specific paths; committing them pollutes team defaults or leaks sensitive information
- Stage business files explicitly; never use `git add .` / `git add -A`
- Before committing, run `git diff --cached --name-only` to check the staged list
- Keep local config changes in the workspace: do not commit them and do not accidentally stash them
- If a config change really must be committed → ask the user first

## Where skill / agent Files Are Written

When creating skill / agent files, write to the current project's `.claude/` or `.agents/` subdirectory by default. Never write automatically to the global `~/.claude/` directory.

Write to `~/.claude/` only when the user explicitly says "install globally" or "write to the global directory".
