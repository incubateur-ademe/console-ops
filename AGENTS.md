# Console OPS

Présentation, lancement et variables : [README.md](README.md).

## Règles

- Le dépôt est public. Aucun secret, aucune adresse interne ni aucun nom de startup réel dans le code, les tests ou les commits.
- Les API s'appellent côté serveur, par `src/lib/api`. Seuls le cookie de session et `X-Request-ID` leur sont transmis.
- Le comportement dépend du `code` d'une erreur, jamais de son `title`.
- Une valeur inconnue rendue par une API s'affiche comme inconnue, jamais comme un état sain.
- Le code s'écrit en anglais : fichiers, identifiants, scripts, variables d'environnement, routes techniques, tests et commentaires. Seul un objet métier sans équivalent anglais garde son nom français. Les textes affichés et la documentation restent en français.
- Pas de commentaire, sauf quand la raison du code n'est pas évidente.

## Textes affichés

- Dire quoi faire, sans justifier. Vouvoyer.
- Titre et libellé : groupe nominal court. Bouton : infinitif. Aide et erreur : impératif.
- Une introduction seulement si elle porte une information absente de l'écran.
- État vide : dire qu'il n'y a rien, puis l'action possible.
- Erreur : dire ce qui s'est passé, puis ce qu'il reste à faire.
- Noms d'affichage plutôt que clés techniques, dates en toutes lettres.
- Jamais de tiret cadratin.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
