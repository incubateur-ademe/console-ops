#!/bin/sh
# PreToolUse hook: blocks access to .env files, except .env.example.
# Guards against accidental access: a command that builds the file name gets through.
# Exit 2 = call blocked, message on stderr.

set -u

block() {
  printf '%s\n' "BLOCKED: $1. .env files hold secrets, only .env.example is allowed." >&2
  exit 2
}

command -v jq >/dev/null 2>&1 || block "jq is missing, install it"

input=$(cat)
tool=$(printf '%s' "$input" | jq -er '.tool_name | strings') || block "unreadable input"

case "$tool" in
  Read|Write|Edit|NotebookEdit)
    target=$(printf '%s' "$input" | jq -er '.tool_input | .file_path // .notebook_path | strings') \
      || block "unreadable path"
    target=$(basename -- "$target")
    ;;
  Grep)
    target=$(printf '%s' "$input" | jq -er '.tool_input | [.path, .glob] | map(strings) | join("\n")') \
      || block "unreadable search"
    ;;
  Bash)
    target=$(printf '%s' "$input" | jq -er '.tool_input.command | strings') || block "unreadable command"
    ;;
  *) exit 0 ;;
esac

if printf '%s\n' "$target" \
  | tr -d "\"'\\\\" \
  | tr 'A-Z' 'a-z' \
  | tr -c 'a-z0-9_.*?[]\n-' '\n' \
  | grep -E '^\.(env([.*?[]|$)|e?n?[*?[])' \
  | grep -qvx '\.env\.example'; then
  block "$tool targets a .env file"
fi

exit 0
