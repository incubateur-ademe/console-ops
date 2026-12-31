#!/bin/sh
# Hook PreToolUse : bloque l'accès aux fichiers .env, sauf .env.example.
# Garde-fou contre l'accès par erreur : une commande qui construit le nom du fichier passe.
# Sortie 2 = appel bloqué, message sur stderr.

set -u

bloquer() {
  printf '%s\n' "BLOQUÉ : $1. Les fichiers .env contiennent des secrets, seul .env.example est permis." >&2
  exit 2
}

command -v jq >/dev/null 2>&1 || bloquer "jq est absent, installez-le"

input=$(cat)
tool=$(printf '%s' "$input" | jq -er '.tool_name | strings') || bloquer "entrée illisible"

case "$tool" in
  Read|Write|Edit|NotebookEdit)
    cible=$(printf '%s' "$input" | jq -er '.tool_input | .file_path // .notebook_path | strings') \
      || bloquer "chemin illisible"
    cible=$(basename -- "$cible")
    ;;
  Grep)
    cible=$(printf '%s' "$input" | jq -er '.tool_input | [.path, .glob] | map(strings) | join("\n")') \
      || bloquer "recherche illisible"
    ;;
  Bash)
    cible=$(printf '%s' "$input" | jq -er '.tool_input.command | strings') || bloquer "commande illisible"
    ;;
  *) exit 0 ;;
esac

if printf '%s\n' "$cible" \
  | tr -d "\"'\\\\" \
  | tr 'A-Z' 'a-z' \
  | tr -c 'a-z0-9_.*?[]\n-' '\n' \
  | grep -E '^\.(env([.*?[]|$)|e?n?[*?[])' \
  | grep -qvx '\.env\.example'; then
  bloquer "$tool vise un fichier .env"
fi

exit 0
