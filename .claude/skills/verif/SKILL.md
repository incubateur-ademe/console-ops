---

name: verif
description: Vérifier un changement de console-ops par le lint, les types, les tests, le build et une relecture des pages à l'écran
---

# Vérification

## 1. Contrôles

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

Corriger la cause d'une erreur, jamais le contrôle.

## 2. Pages à l'écran

Pour tout changement visible, relire les pages touchées à 1440 et 375 px de large, en thème clair et sombre, avec ces deux commandes lancées en parallèle :

```bash
pnpm mock:api
```

```bash
OBS_CONSOLE_URL=http://127.0.0.1:4010 WAF_OPS_URL=http://127.0.0.1:4010 pnpm dev
```

- Tester chaque rôle avec le cookie `_oauth2_proxy_gh` : `secops`, `team`, `empty`, `member`, `none`.
- Tester les pannes en relançant l'API de test avec `OUTAGE=obs`, puis `OUTAGE=waf`.

## 3. Relecture

- Le rôle `team` ne voit que ses startups.
- Aucun secret, aucune adresse interne ni aucun nom de startup réel n'entre dans le dépôt.
- Les textes suivent les règles d'`AGENTS.md`.

## 4. Résumé

Donner le résultat de chaque contrôle, les pages relues et ce qui n'a pas été vérifié. Signaler les défauts hors du périmètre sans les corriger d'office.
