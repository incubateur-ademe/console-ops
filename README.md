# Console OPS

Console des équipes de l'incubateur ADEME. Chaque équipe y voit ses apps, l'état de leurs logs et la configuration de leurs WAF. La console est en lecture seule.

## Fonctionnement

La console est une app Next.js sans base de données ni secret. Elle lit deux API internes, `obs-console` pour les logs et `waf-ops` pour les WAF.

Un oauth2-proxy placé devant la console gère la connexion GitHub. La console transmet le cookie de session aux deux API, qui vérifient l'identité et filtrent les données. Les en-têtes d'identité reçus du navigateur sont ignorés.

| Rôle | Accès |
|---|---|
| `secops` | Toutes les startups |
| `team` | Les startups de l'équipe |
| `member`, `none` | L'accueil |

Quand une API est en panne, les pages qui dépendent de l'autre restent utilisables.

## Développement

Il faut la version de Node du `.nvmrc` et pnpm.

```bash
pnpm install
cp .env.example .env.local
```

Lancer l'API factice et la console dans deux terminaux :

```bash
pnpm api:factice
```

```bash
pnpm dev
```

L'API factice sert des startups inventées. La valeur du cookie `_oauth2_proxy_gh` choisit le rôle, à poser depuis la console du navigateur :

```js
document.cookie = "_oauth2_proxy_gh=team"
```

Les valeurs possibles sont `secops`, `team`, `vide` (équipe sans app), `member` et `none`. `PANNE=obs` ou `PANNE=waf` devant `pnpm api:factice` simule une panne.

Contrôles : `pnpm lint`, `pnpm typecheck`, `pnpm test` et `pnpm build`.

## Configuration

| Variable | Rôle |
|---|---|
| `OBS_CONSOLE_URL` | Adresse de l'API `obs-console` |
| `WAF_OPS_URL` | Adresse de l'API `waf-ops` |
| `COOKIE_SESSION` | Nom du cookie d'oauth2-proxy, `_oauth2_proxy_gh` par défaut |
| `DEMANDE_URL` | Adresse du formulaire de demande à secops, facultative |

Ces variables sont lues au démarrage du serveur, jamais au build.

## Déploiement

Le `Dockerfile` produit une image qui écoute sur le port 3000. `/sante` répond `ok` sans interroger les API.

La console ne doit pas être joignable sans passer par oauth2-proxy.
