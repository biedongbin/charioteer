#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
RULES_SRC="$SCRIPT_DIR/rules"
SKILL_SRC="$SCRIPT_DIR/skills/retell"

TARGET="claude"
SCOPE="project"
DIR="."
WITH_SKILL=0
DRY_RUN=0

usage() {
  cat <<'EOF'
flash-rules installer

Usage:
  ./install.sh [options]

Options:
  --target claude|dsh|agents   Install target (default: claude)
  --scope project|user         Install scope (default: project; user only for claude)
  --dir <path>                 Project root for project scope (default: .)
  --with-skill                 Also install the Retell skill (claude / dsh)
  --dry-run                    Print actions without writing
  -h, --help                   Show this help

Destinations:
  claude + project   <dir>/.claude/rules/
  claude + user      ~/.claude/rules/
  dsh + project      <dir>/.agents/rules/
  agents + project   <dir>/AGENTS.md (managed block)
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --target)
      [[ $# -ge 2 ]] || { echo "missing value for --target" >&2; exit 2; }
      TARGET="$2"; shift 2 ;;
    --scope)
      [[ $# -ge 2 ]] || { echo "missing value for --scope" >&2; exit 2; }
      SCOPE="$2"; shift 2 ;;
    --dir)
      [[ $# -ge 2 ]] || { echo "missing value for --dir" >&2; exit 2; }
      DIR="$2"; shift 2 ;;
    --with-skill) WITH_SKILL=1; shift ;;
    --dry-run) DRY_RUN=1; shift ;;
    -h|--help) usage; exit 0 ;;
    *) echo "Unknown option: $1" >&2; usage >&2; exit 2 ;;
  esac
done

case "$TARGET" in
  claude|dsh|agents) ;;
  *) echo "--target must be one of: claude, dsh, agents" >&2; exit 2 ;;
esac

case "$SCOPE" in
  project|user) ;;
  *) echo "--scope must be project or user" >&2; exit 2 ;;
esac

if [[ "$SCOPE" == "user" && "$TARGET" != "claude" ]]; then
  echo "--scope user is only supported for --target claude" >&2; exit 2
fi

if [[ "$TARGET" == "agents" && "$WITH_SKILL" -eq 1 ]]; then
  echo "--with-skill is not supported for --target agents" >&2; exit 2
fi

if [[ "$SCOPE" == "project" && ! -d "$DIR" ]]; then
  echo "project directory not found: $DIR" >&2; exit 2
fi

if [[ "$TARGET" == "claude" ]]; then
  if [[ "$SCOPE" == "user" ]]; then
    DEST="$HOME/.claude/rules"
    SKILL_DEST="$HOME/.claude/skills/retell"
  else
    DEST="$DIR/.claude/rules"
    SKILL_DEST="$DIR/.claude/skills/retell"
  fi
elif [[ "$TARGET" == "dsh" ]]; then
  DEST="$DIR/.agents/rules"
  SKILL_DEST="$DIR/.agents/skills/retell"
fi

run() {
  if [[ "$DRY_RUN" -eq 1 ]]; then
    printf '[dry-run] %s\n' "$*"
  else
    "$@"
  fi
}

install_rules() {
  run mkdir -p "$DEST"
  local count=0
  for f in "$RULES_SRC"/*.md; do
    run cp "$f" "$DEST/$(basename "$f")"
    count=$((count + 1))
  done
  echo "Installed $count rules -> $DEST"
}

install_skill() {
  run mkdir -p "$SKILL_DEST"
  run cp "$SKILL_SRC/SKILL.md" "$SKILL_DEST/SKILL.md"
  echo "Installed Retell skill -> $SKILL_DEST"
}

install_agents() {
  local file="$DIR/AGENTS.md"
  if [[ "$DRY_RUN" -eq 1 ]]; then
    echo "[dry-run] append flash-rules block to $file"
    return
  fi
  local tmp
  tmp="$(mktemp)"
  if [[ -f "$file" ]]; then
    awk '
      /<!-- flash-rules:start -->/ {skip=1; next}
      /<!-- flash-rules:end -->/ {skip=0; next}
      !skip {print}
    ' "$file" > "$tmp"
  fi
  {
    if [[ -s "$tmp" ]]; then
      cat "$tmp"
      printf '\n'
    fi
    printf '<!-- flash-rules:start -->\n'
    for f in "$RULES_SRC"/*.md; do
      cat "$f"
      printf '\n\n'
    done
    printf '<!-- flash-rules:end -->\n'
  } > "$file"
  rm -f "$tmp"
  echo "Installed rules -> $file (managed block)"
}

if [[ "$TARGET" == "agents" ]]; then
  install_agents
else
  install_rules
  [[ "$WITH_SKILL" -eq 1 ]] && install_skill
fi
