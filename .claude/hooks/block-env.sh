#!/bin/sh
# Hook PreToolUse : bloque l'accès aux fichiers .env, sauf .env.example.
# Sortie 2 = appel bloqué, message sur stderr.

set -u

input=$(cat)
tool=$(printf '%s' "$input" | jq -r '.tool_name // empty')

bloquer() {
  printf '%s\n' "BLOQUÉ : $1. Les fichiers .env contiennent des secrets, seul .env.example est permis." >&2
  exit 2
}

case "$tool" in
  Read|Write|Edit|NotebookEdit)
    path=$(printf '%s' "$input" | jq -r '.tool_input.file_path // .tool_input.notebook_path // empty')
    case "$(basename -- "$path")" in
      .env.example) ;;
      .env|.env.*) bloquer "accès à $path" ;;
    esac
    ;;
  Bash)
    if printf '%s' "$input" | jq -r '.tool_input.command // empty' \
      | tr -c 'A-Za-z0-9_.*?\n-' '\n' \
      | grep -E '^\.env([.*?]|$)' \
      | grep -qvx '\.env\.example'; then
      bloquer "la commande vise un fichier .env"
    fi
    ;;
esac

exit 0
