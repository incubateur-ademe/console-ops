# Console OPS

Console des équipes de l'incubateur ADEME. Chaque équipe y voit ses apps, l'état de leurs logs et la configuration de leurs WAF. Les responsables y branchent leurs apps à la collecte de logs.

## Fonctionnement

La console est une app Next.js sans base de données ni secret. Elle lit deux API internes, `obs-console` pour les logs et `waf-ops` pour les WAF.

Un oauth2-proxy placé devant la console gère la connexion GitHub. La console transmet le cookie de session aux deux API, qui vérifient l'identité et filtrent les données. Les en-têtes d'identité reçus du navigateur sont ignorés.

| Rôle             | Accès                    |
| ---------------- | ------------------------ |
| `secops`         | Toutes les startups      |
| `team`           | Les startups de l'équipe |
| `member`, `none` | La documentation         |

Quand une API est en panne, les pages qui dépendent de l'autre restent utilisables.

## Documentation

Les pages sont des fichiers MDX dans `src/content/docs`, servis sous `/docs` avec Fumadocs. `meta.json` fixe leur ordre et leurs groupes. Leur contenu est public, comme le dépôt.

Chaque page existe en Markdown à l'adresse `/docs/<page>.md`. `/llms.txt` liste les pages et `/llms-full.txt` les regroupe.

## Développement

Il faut la version de Node du `.nvmrc` et pnpm.

```bash
pnpm install
cp .env.example .env.local
```

Lancer l'API de test et la console dans deux terminaux :

```bash
pnpm mock:api
```

```bash
pnpm dev
```

L'API de test sert des startups inventées. La valeur du cookie `_oauth2_proxy_gh` choisit le rôle, à poser depuis la console du navigateur :

```js
document.cookie = "_oauth2_proxy_gh=team";
```

Les valeurs possibles sont `secops`, `team`, `empty` (équipe sans app), `member` et `none`. `OUTAGE=obs` ou `OUTAGE=waf` devant `pnpm mock:api` simule une panne. `OUTAGE=platforms`, `OUTAGE=ceilings`, `OUTAGE=infra-alerts`, `OUTAGE=alerts` et `OUTAGE=push` simulent des plateformes, des plafonds, une modification d'alerte d'infrastructure, des alertes d'équipe ou des notifications du navigateur pas encore en service. `LATENCY_MS=1500` retarde chaque réponse de 1,5 seconde.

Contrôles : `pnpm lint`, `pnpm typecheck`, `pnpm test` et `pnpm build`. `pnpm format` corrige la mise en forme.

## Configuration

| Variable              | Rôle                                                        |
| --------------------- | ----------------------------------------------------------- |
| `OBS_CONSOLE_URL`     | Adresse de l'API `obs-console`                              |
| `WAF_OPS_URL`         | Adresse de l'API `waf-ops`                                  |
| `SESSION_COOKIE_NAME` | Nom du cookie d'oauth2-proxy, `_oauth2_proxy_gh` par défaut |
| `DEMANDE_OPS_URL`     | Adresse du formulaire de demande à secops, facultative      |

Ces variables sont lues au démarrage du serveur, jamais au build.

## Déploiement

Le `Dockerfile` produit une image qui écoute sur le port 3000. `/healthz` répond `ok` sans interroger les API.

La console ne doit pas être joignable sans passer par oauth2-proxy.
