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

| Fichiers                              | Tests                                      |
| ------------------------------------- | ------------------------------------------ |
| `src/lib/api/*.ts`, messages d'erreur | `tests/api.test.ts`, avec `fetch` simulé   |
| `src/lib/roles.ts`                    | `tests/roles.test.ts`                      |
| Pages, composants, mise en forme      | Relecture à l'écran, voir le skill `verif` |

## 2. Proposer les scénarios

Se limiter au strict essentiel fonctionnel :

- cookie de session et en-têtes transmis aux API ;
- droits par rôle ;
- comportement selon le `code` d'une erreur.

Ne pas tester la mise en forme, les libellés ni les fonctions triviales. Compléter un test existant avant d'en créer un. Présenter les scénarios et attendre l'accord avant d'écrire.

## 3. Écrire et lancer

- Écrire les tests en anglais.
- Suivre le style des tests existants, avec des assertions précises.
- N'utiliser que des startups inventées et des adresses d'exemple (`example.org`, `192.0.2.0/24`).
- Vérifier qu'un nouveau test échoue quand on retire le code qu'il couvre.
- Lancer `pnpm test`, puis le skill `verif`.
