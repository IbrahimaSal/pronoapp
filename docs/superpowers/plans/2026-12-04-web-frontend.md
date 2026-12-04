# MatchFlair web : plan d'implémentation

> **Pour les agents :** ce plan est une feuille de route de tickets. Chaque étape devient un ticket rédigé avec
> `/ticket`, puis implémenté avec `/implement`, qui produit son propre plan détaillé (phases, gates, tests). Les
> cases `- [ ]` suivent l'avancement.

**Objectif :** MatchFlair jouable sur `matchflair.app` dans un navigateur, téléphone d'abord, avec les écrans joueur
du mobile.

**Architecture :** app Next.js (App Router) dans le monorepo NX, en rendu serveur. Elle sert de BFF : session opaque
en cookie httpOnly, jetons de l'API gardés dans Redis, appels vers `http://api:3000` par le réseau Docker. Le live
passe en direct du navigateur au data-service.

**Stack :** Next.js (16.5.0 au 2026-12-04, à revérifier), `@nx/next` 22.0.1, React 19, ioredis, socket.io-client,
client API généré depuis le Swagger.

**Conception :** `docs/superpowers/specs/2026-12-04-web-frontend-design.md`, à lire avec ce plan.

## Pourquoi une feuille de route et pas un plan pas à pas

La conception couvre cinq sous-systèmes indépendants : infrastructure, outillage, libs partagées, socle web,
écrans. La règle du projet fait passer tout code par `/implement`, ticket par ticket. Et la syntaxe exacte de
Next.js 16.5 doit être lue dans la doc de la version installée (`node_modules/next/dist/docs`), ce que `/web-impl`
imposera. Écrire aujourd'hui les signatures et les tests de chaque écran reviendrait à deviner des API.

## Contraintes globales

- pnpm uniquement, jamais npx (`pnpm dlx` pour les outils ponctuels).
- Docker : `--platform linux/amd64`.
- Jetons de l'API jamais exposés au navigateur. Cookie : `httpOnly`, `Secure`, `SameSite=Lax`, valeur opaque.
- Sessions Redis : clés `web:session:<id>`, durée 7 jours (celle du jeton de renouvellement).
- Chaque Server Action et chaque Route Handler vérifie la session avant tout appel à l'API.
- Un seul renouvellement de jeton à la fois par session.
- Contrat de l'API métier inchangé.
- Textes en français, via le dictionnaire i18n partagé.
- Identité du mobile (`mobile/src/theme`) avec les corrections WCAG AA : `t3` à 4,5:1 minimum pour le texte, rouge
  éclairci pour les petits textes, 12 px minimum en `rem`, focus visible cyan, `prefers-reduced-motion` respecté.
- Points de rupture : téléphone < 640 px, tablette 640-1024 px, ordinateur > 1024 px. Zones tactiles de 44 px minimum.
- Vérification visuelle obligatoire à largeur téléphone (360 px) et ordinateur (1440 px) pour tout écran.
- Ne pas pousser sur `main` sans accord : les workflows de déploiement visent encore l'ancien compte AWS (US-087).

## Points de vigilance (non couverts par la conception, à tester dans le ticket indiqué)

1. **Fuseau horaire au rendu serveur.** Le serveur tourne en UTC, les joueurs sont en France. Les heures de match
   rendues côté serveur ne doivent pas différer de celles du navigateur (heure fausse ou erreur d'hydratation).
   Voir aussi BUG-016. Test dans l'étape 5 : un match à 21:00 heure de Paris s'affiche « 21:00 » au rendu serveur
   comme après hydratation, en heure d'hiver et en heure d'été.
2. **Session expirée pendant une action.** Jeton de renouvellement expiré ou révoqué au moment de valider un
   pronostic : redirection vers `/connexion` avec retour à la page d'origine, sans perte silencieuse. Test dans
   l'étape 4.
3. **Petits écrans et clavier virtuel.** À 320-360 px : aucun défilement horizontal, et le bouton de validation d'un
   pronostic reste visible quand le clavier numérique est ouvert. Test dans les étapes 3 et 6.
4. **Redis indisponible.** Page d'erreur claire, pas de boucle de redirection entre `/` et `/connexion`. Test dans
   l'étape 4.
5. **Coup d'envoi passé entre l'affichage et la validation.** L'API refuse le pronostic : message clair, formulaire
   verrouillé, pas d'erreur générique. Test dans l'étape 6.

---

## Étape 1 : passer l'instance en t3.small

**Ticket :** US-096 · infra · 1 point · aucune dépendance

**Fichiers :** `infra/variables.tf` ou `infra/ec2.tf` (`instance_type`), `deploy/docker-compose.prod.yml` (limites
mémoire), `CLAUDE.md` (mention « t3.micro free tier »).

**Fournit :** une instance de 2 Go, à la même IP élastique `15.236.21.122`.

- [ ] `terraform plan` ne montre qu'un changement en place de `instance_type`, sans destruction ni nouvelle IP.
- [ ] L'utilisateur lance `terraform apply` (arrêt de quelques minutes).
- [ ] Les 4 services repartent seuls ; `https://api.matchflair.app/api-docs` et `https://matchflair.app` répondent
      200 ; `free -m` montre environ 2 Go.
- [ ] Limites mémoire relevées dans le compose, avec une réserve pour le futur conteneur web.
- [ ] Commit.

## Étape 2 : créer le skill `/web-impl`

**Ticket :** US-097 · outillage · 2 points · aucune dépendance

**Fichiers :** `.claude/commands/web-impl.md` (même format que `mobile-impl.md` et `back-impl.md`) et ses fichiers de
référence si skill-creator les recommande ; ligne `Phase 5 bis` (ou équivalent) dans `.claude/commands/implement.md`.

**Fournit :** le skill de couche web que `/implement` appelle, sans quoi il s'arrête.

Contenu, issu de la conception et de l'analyse de la discussion sur les skills Next.js :
- méthode, pas de syntaxe d'API : relever le projet (version installée réelle, routeur, `next.config`), lire la doc
  de la version installée, planifier serveur et client, coder, relire avec les bonnes pratiques, vérifier ;
- liste de bonnes pratiques de 20 règles au plus : requêtes parallèles, pas d'imports par fichiers « barrel »,
  chargement différé des composants lourds, session vérifiée dans chaque Server Action, validation côté serveur,
  aucun secret côté client, composants client aux feuilles de l'arbre, états chargement / erreur / introuvable,
  accessibilité ;
- règles du projet : BFF et contraintes globales ci-dessus, client API seulement côté serveur, i18n français ;
- gate de vérification visuelle à 360 px et 1440 px, sur le modèle de `/mobile-impl` ;
- renvoi à `frontend-design` pour la mise en page desktop et les textes, dans les limites de l'identité gardée.

- [ ] Skill rédigé avec skill-creator.
- [ ] Testé avec skill-creator sur 3 demandes : une page en lecture, un formulaire avec Server Action, une page
      protégée. Les résultats respectent les contraintes globales.
- [ ] `/implement` appelle `/web-impl` pour la couche web.
- [ ] Commit.

## Étape 3 : libs partagées entre web et mobile

> **Révisé le 2026-12-04 (US-098)** : le client API généré n'est pas partagé. Il est obsolète (13 routes sur 83),
> inutilisé par le mobile, et le Swagger n'a aucune réponse typée. US-098 partage types, i18n et formats
> (`@matchflair/shared-types`, `@matchflair/i18n`, `@matchflair/format`) ; le web écrit son client serveur typé en
> US-100. Le texte ci-dessous est l'intention d'origine.

**Ticket :** US-098 · refactor · 3 points · aucune dépendance

**Fichiers :** nouvelles libs NX sous `libs/shared/` : types (depuis `mobile/src/types`), client API généré (depuis
`mobile/src/api/generated` ; mettre à jour le chemin de sortie du script `api:generate-client` dans `package.json`),
i18n (depuis `mobile/src/i18n`), formats (depuis `mobile/src/utils/dateFormat.ts`, `competition-labels.ts`,
`predictionFormat.ts`). Imports du mobile mis à jour vers les alias TS. `tokenStorage`, `navigationRef` et
`resolveAvatar` restent dans le mobile.

**Fournit :** des alias TS (par exemple `@matchflair/shared-types`, `@matchflair/api-client`,
`@matchflair/i18n`, `@matchflair/format`) utilisables par le web. Les noms définitifs sont fixés dans le ticket.

- [ ] Aucun changement de comportement : mêmes tests mobile au vert, build Android release qui passe.
- [ ] Le client API généré ne dépend ni de React Native ni d'AsyncStorage (l'injection du jeton reste côté
      consommateur).
- [ ] Les fonctions de format prennent un fuseau horaire explicite (point de vigilance 1), avec un test « 21:00 à
      Paris » en hiver et en été.
- [ ] Vérification rapide sur le Samsung : connexion, une ligue, un pronostic.
- [ ] Commit.

## Étape 4 : socle web (app, thème, gabarit, déploiement)

**Ticket :** US-099 · web + infra · 5 points · dépend des étapes 1, 2 et 3

**Fichiers :** nouvelle app NX `web/` (Next.js, App Router), `web/Dockerfile`, dépôt ECR `pronoapp-web` dans
`infra/ecr.tf`, service `web` dans `deploy/docker-compose.prod.yml`, `deploy/Caddyfile` (`matchflair.app` vers
`web:3000`, sauf `/matchflair.apk` servi par Caddy), `deploy/update.sh` (tag `WEB_TAG`).

**Fournit :** le thème (jetons du mobile corrigés WCAG, Outfit et DM Mono), le gabarit responsive (onglets en bas
sur téléphone, barre latérale à partir de 640 px, panneau annexe à partir de 1024 px), la page `/android` (reprise
de `deploy/site/index.html`), une page `/connexion` sans logique, les pages d'erreur et d'introuvable.

- [x] `pnpm nx build web` passe, l'image tourne dans le compose, `https://matchflair.app/android` affiche la page de
      téléchargement, `/matchflair.apk` télécharge toujours le même fichier (même sha256).
- [x] Gabarit vérifié à 320, 360, 768 et 1440 px : aucun défilement horizontal (point de vigilance 3).
- [x] Mémoire du conteneur web mesurée sous charge légère et limite fixée dans le compose.
- [x] Commit.

## Étape 5 : session BFF et connexion email et Google

**Ticket :** US-100 · web · 5 points · dépend de l'étape 4

**Fournit, pour toutes les étapes suivantes :** un accès serveur à la session (lecture de l'utilisateur connecté et
client API authentifié, avec renouvellement transparent), la protection des pages joueur (redirection vers
`/connexion?retour=<chemin>`), et la déconnexion.

- [x] Connexion email, inscription, saisie du code de vérification, renvoi du code.
- [x] Connexion Google via Google Identity Services et le client web existant (projet 860088209326), `idToken`
      transmis à `POST /auth/google`.
- [x] Cookie `httpOnly`, `Secure`, `SameSite=Lax`, valeur opaque ; aucun jeton dans le HTML, le JavaScript ou le
      stockage du navigateur (à vérifier dans les outils de développement).
- [x] Cinq requêtes simultanées avec un jeton d'accès expiré déclenchent un seul `POST /auth/refresh`.
- [x] Jeton de renouvellement expiré ou révoqué : redirection vers `/connexion` puis retour à la page d'origine
      (point de vigilance 2).
- [x] Redis arrêté : page d'erreur, aucune boucle de redirection (point de vigilance 4).
- [x] Déconnexion : clé `web:session:<id>` supprimée et `POST /auth/logout` appelé.
- [x] Commit, puis `/security-review`.

## Étape 6 : écrans pronostics et matchs

**Ticket :** US-101 · web · 5 points · dépend de l'étape 5

> **Découpage du 2026-12-04** (rédaction d'US-101) : 8 écrans dépassaient 5 points, et `DashboardScreen` et
> `SportEventsScreen` ne sont plus atteignables sur mobile. US-101 (5 pts) : compétitions, détail d'un match,
> pronostic, vigilances 1, 3 et 5. US-106 (3 pts) : accueil et navigation. US-107 (3 pts) : live et reprise après
> veille. US-108 (2 pts) : Mes pronostics et détail des points. US-109 (3 pts, ajouté le 2026-12-04) : prono rapide sur la
> carte de match, exigence non négociable, à livrer avant US-106. Le texte ci-dessous est l'intention d'origine.

**Écrans :** Accueil, Dashboard, Événements par sport, Détail match (live par socket.io direct vers
`wss://live.matchflair.app/live` ; le gateway accepte déjà toutes les origines), Formulaire de pronostic, Mes
pronostics, Résultats, Barème.

- [ ] Parité fonctionnelle avec le mobile, vérifiée écran par écran à 360 et 1440 px.
- [x] Heures de match identiques au rendu serveur et après hydratation (point de vigilance 1).
- [x] Bouton de validation visible avec le clavier numérique ouvert (point de vigilance 3).
- [x] Coup d'envoi passé entre l'affichage et la validation : message clair et formulaire verrouillé (point de
      vigilance 5).
- [ ] Le live reprend après la mise en veille du téléphone.
- [x] Commit.

## Étape 7 : écrans ligues

**Ticket :** US-102 · web · 5 points · dépend de l'étape 5

> **2026-12-04** : la journée de ligue passe dans US-106 (destination des cartes de l'accueil). Le reste (7 écrans
> au départ, environ 2 400 lignes mobiles) dépasse 5 points. Découpage validé : US-102 (mes ligues, rejoindre,
> classement, quitter / supprimer), US-110 (créer une ligue, modifier ses compétitions), US-111 (règles, classement
> global).

**Écrans :** Mes ligues, Créer une ligue, Rejoindre une ligue (par code), Détail ligue, Journée de ligue, Règles,
Classement. Sur ordinateur, journée et classement côte à côte dans le détail d'une ligue.

- [ ] Parité fonctionnelle avec le mobile, vérifiée à 360 et 1440 px.
- [ ] Commit.

## Étape 8 : écrans profil

**Ticket :** US-103 · web · 3 points · dépend de l'étape 5

**Écrans :** Profil, Modifier le profil (pseudo et avatar), Badges.

- [ ] Parité fonctionnelle avec le mobile, vérifiée à 360 et 1440 px.
- [ ] Commit.

## Étape 9 : PWA et passe d'accessibilité

**Ticket :** US-104 · web · 2 points · dépend des étapes 6, 7 et 8

> **2026-12-04** : étapes 6 à 9 livrées en code (US-101 à US-104, US-106 à US-111) ; restent les vérifications sur
> appareil et la mise en production.

- [ ] Manifeste et icônes dérivées du logo ; installation vérifiée sur Chrome Android et Safari iOS (ajout à l'écran
      d'accueil, ouverture en plein écran).
- [ ] Parcours complet au clavier sur ordinateur : connexion, ligue, pronostic.
- [ ] Contrastes vérifiés par un outil d'audit sur les écrans principaux ; aucun texte sous 4,5:1.
- [ ] Commit.

---

## Ordre et parallélisme

```
Étape 1 (t3.small) ─┐
Étape 2 (/web-impl) ─┼─> Étape 4 (socle) ─> Étape 5 (session) ─┬─> Étape 6 (pronostics)  ─┐
Étape 3 (libs)  ────┘                                          ├─> Étape 7 (ligues)      ─┼─> Étape 9 (PWA, a11y)
                                                               └─> Étape 8 (profil)      ─┘
```

Les étapes 1, 2 et 3 sont indépendantes et peuvent se faire dans n'importe quel ordre. Total estimé : 31 points.

## Hors plan

US-094 (Microsoft sur le web), US-095 (lien d'invitation avec aperçu), la page `/confidentialite` (avec le texte de
la politique, dans US-090), la page `/suppression-compte` et la suppression de compte (ticket à créer), le
déploiement continu (US-087).
