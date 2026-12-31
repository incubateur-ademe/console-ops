---
name: add-tests
description: Ajouter des tests Vitest pour le changement en cours dans console-ops
---

# Ajout de tests

## 1. Repérer ce qui change

```bash
git diff main --name-only
git log main..HEAD --oneline
```

| Fichiers | Tests |
|---|---|
| `src/lib/api/relais.ts` | `tests/relais.test.ts` |
| `src/lib/api/appel.ts`, `schemas.ts` | `tests/appel.test.ts`, avec `fetch` simulé |
| `src/lib/*.ts` | `tests/affichage.test.ts` |
| Pages et composants | Relecture à l'écran, voir le skill `verif` |

## 2. Proposer les scénarios

Couvrir le cas nominal, puis les cas propres à cette app :

- session absente, expirée ou découpée en plusieurs cookies ;
- API injoignable, réponse hors contrat, code d'erreur inconnu ;
- valeur inconnue rendue par une API, qui ne doit jamais s'afficher comme un état sain ;
- ressource d'une autre startup.

Présenter les scénarios et attendre l'accord avant d'écrire.

## 3. Écrire et lancer

- Suivre le style des tests existants, avec des assertions précises.
- N'utiliser que des startups inventées et des adresses d'exemple (`example.org`, `192.0.2.0/24`).
- Vérifier qu'un nouveau test échoue quand on retire le code qu'il couvre.
- Lancer `pnpm test`, puis le skill `verif`.
