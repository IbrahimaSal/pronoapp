# MatchFlair web : conception

**Date** : 2026-12-04
**Statut** : en relecture

## Intention

Rendre MatchFlair jouable dans un navigateur, à l'adresse `matchflair.app`, avant d'attaquer les tickets de sécurité.
Le web sera surtout ouvert sur smartphone (lien partagé, iPhone sans App Store), mais doit rester confortable sur
ordinateur. Il sert aussi de vitrine technique auprès de recruteurs : les choix d'architecture doivent être
défendables par le problème qu'ils résolvent, pas par la technologie qu'ils montrent.

Le splash et les écrans d'explication ne sont pas repris : sur le web, le serveur sait avant d'envoyer la page si la
session existe, donc un splash ne masquerait aucune attente. L'identité visuelle est portée par l'écran de connexion.

## Objectifs

- Les écrans joueur du mobile, adaptés au web, avec le responsive en très haute priorité (téléphone d'abord, puis
  tablette et ordinateur).
- `matchflair.app` devient l'application. La page de téléchargement de l'APK déménage sur `/android`.
- Trois améliorations propres au web en v1 :
  1. installation sur l'écran d'accueil (PWA : manifeste et icônes) ;
  2. une adresse réelle par écran (retour navigateur, rechargement, nouvel onglet) ;
  3. accessibilité de base (clavier, contrastes, lecteurs d'écran).
- Connexion par email (avec inscription et code de vérification) et par Google.

## Non-objectifs

- Les 9 écrans d'administration : ils restent sur le mobile.
- Le splash et les écrans d'explication du jeu (onboarding) : absents du web ; l'utilisateur envisage aussi de les
  retirer du mobile, hors périmètre ici.
- Le mode hors connexion de la PWA et les notifications push (à étudier à part, non promises sur iPhone).
- La connexion Microsoft : reportée à US-094 (le mobile passe par une WebView, absente du web).
- Le lien d'invitation `/rejoindre/<code>` et son aperçu WhatsApp : reportés à US-095, avec un aperçu
  personnalisé (nom de la ligue) qui demandera une route publique dans l'API. En v1, on rejoint une ligue avec le
  code, comme sur le mobile.
- Toute modification du contrat de l'API métier.
- La page `/suppression-compte` : elle arrivera avec le ticket de suppression de compte, puisque la fonction
  n'existe pas encore dans l'interface (décision prise par Claude, à confirmer).
- Le déploiement continu : il relève d'US-087.

## Anti-objectifs

- Des jetons d'API lisibles par le JavaScript du navigateur.
- Des pages qui arrivent vides puis se remplissent, là où le serveur pouvait les rendre.
- Un BFF qui recopie l'API champ par champ sans autre raison d'être.
- Un affichage desktop qui n'est qu'un téléphone étiré sur 1 900 px, ou un affichage téléphone qui déborde.

## Contraintes

- Monorepo NX 22.0.1 + pnpm (jamais npx : utiliser `pnpm dlx`). Au 2026-12-04, Next.js est en 16.5.0 et
  `@nx/next@22.0.1` déclare `next >= 14` en dépendance paire : à revérifier au moment de l'installation.
- Hébergement sur l'instance EC2 existante, **passée de t3.micro à t3.small** (2 Go), en 4e conteneur de la pile
  Docker Compose, derrière Caddy. Le passage en t3.small est un prérequis.
- Redis de production en `noeviction`, `maxmemory 96mb`, partagé avec les files BullMQ.
- L'API vérifie les connexions Google et Microsoft à partir d'un `idToken` (`POST /auth/google`,
  `POST /auth/microsoft`). Le client OAuth web du projet Google 860088209326 existe déjà.
- Le flux email existe : `register`, `verify-email`, `resend-code`, `login`, `refresh`, `logout`, `logout-all`.
- Le live (socket.io, namespace `/live` sur `live.matchflair.app`) n'est pas authentifié : il ne diffuse que des
  scores publics.
- Pipeline de skills du projet : `/implement` s'arrête si un skill de couche manque. Il n'existe aucun skill web.

## Approches étudiées

### Récupération des données

| Approche | Principe | Verdict |
|---|---|---|
| **A. Rendu serveur** | Server Components pour les lectures, Server Actions pour les écritures, composants client seulement pour l'interactif | **Retenue** |
| B. Relais simple | Écrans en composants client, un Route Handler `/bff/*` ajoute le jeton | Écartée : pages vides au chargement, aperçus de partage difficiles, Next.js réduit à un relais |
| C. Hybride A + relais | A, plus un relais pour les rechargements côté client | Écartée : le live passe déjà par socket et `router.refresh` couvre le reste ; deux chemins à maintenir |

A est la seule qui tient les engagements : jetons côté serveur, pages déjà remplies sur téléphone, liens
d'invitation avec aperçu. Son coût : chaque écran est réécrit et découpé entre partie serveur et partie interactive.

### Connexion

| Approche | Verdict |
|---|---|
| Jetons dans le `localStorage` du navigateur, comme AsyncStorage sur mobile | Écartée : un script injecté peut emporter un jeton de renouvellement valable 7 jours ; le serveur ignore qui est connecté |
| **BFF : cookie de session opaque, jetons gardés par Next.js** | **Retenue** |

Justification à retenir : le navigateur ne sait pas garder un secret comme une app native. Le BFF masque cette
différence d'environnement, et l'API métier garde son contrat (au sens de Parnas, il cache une décision propre au
client web). Ce n'est pas un adaptateur de contrat. HttpOnly ne neutralise pas une faille XSS : il empêche
seulement qu'un script emporte un jeton réutilisable hors de la page.

### Stockage des sessions

| Approche | Verdict |
|---|---|
| **Session dans Redis, cookie = identifiant opaque** | **Retenue** : Redis existe déjà, révocation réelle, cookie minuscule |
| Cookie chiffré contenant les jetons | Écartée : pas de révocation, cookie proche de la limite de 4 Ko |
| Sessions en mémoire dans Next.js | Écartée : chaque redémarrage déconnecte tout le monde |

### Framework et hébergement

Next.js (choix de l'utilisateur) plutôt qu'une SPA React + Vite ou Angular. Auto-hébergé sur EC2 en t3.small plutôt
que Vercel (plan gratuit non commercial, deux plateformes à gérer).

## Décisions

### Architecture

```
Navigateur ──cookie httpOnly, Secure, SameSite=Lax (id opaque)──> Caddy ──> Next.js (conteneur web)
                                                                             │ web:session:<id> -> Redis
                                                                             │ { accessToken, refreshToken, expiresAt, user }
                                                                             └─Authorization: Bearer─> http://api:3000
Navigateur ──socket.io direct──> live.matchflair.app (data-service)
```

- Next.js (App Router) lit la session dans Redis, appelle l'API par le réseau Docker interne et rend les pages côté
  serveur.
- Chaque Server Action et chaque Route Handler vérifie la session avant tout appel.
- Next.js renouvelle le jeton d'accès avant expiration, un seul renouvellement à la fois par session.
- La session dure autant que le jeton de renouvellement (7 jours). Clés préfixées `web:session:`.
- Déconnexion : suppression de la session Redis puis `POST /auth/logout` sur l'API.
- Connexion Google : le navigateur obtient un `idToken` via Google Identity Services avec le client web existant, le
  transmet à une Server Action, qui appelle `POST /auth/google` et crée la session.
- Le navigateur se connecte directement au live. Le data-service doit accepter l'origine `https://matchflair.app`
  pour socket.io.

### Adresses

| Adresse | Contenu | Servi par |
|---|---|---|
| `/` | Redirige vers `/connexion` ou vers l'accueil selon la session | Next.js |
| `/connexion` | Connexion, inscription, code de vérification email | Next.js |
| écrans joueur | Une adresse par écran | Next.js |
| `/android` | Page de téléchargement de l'APK (reprise de `deploy/site/index.html`) | Next.js |
| `/matchflair.apk` | Fichier APK | Caddy directement |
| `/confidentialite` | Politique de confidentialité (exigée par Google Play) | Next.js |

`www.matchflair.app` redirige vers `matchflair.app` (déjà en place).

### Périmètre des écrans

Écrans joueur à porter : Accueil, Dashboard, Mes ligues, Créer une ligue, Rejoindre une ligue, Détail ligue,
Journée de ligue, Règles de ligue, Classement, Formulaire de pronostic, Mes pronostics, Résultats, Détail match,
Barème, Badges, Profil, Modifier le profil, Événements par sport, Connexion (avec inscription et vérification).

Exclus : Splash, Onboarding, AuthChoice (fusionné dans `/connexion`), les 9 écrans Admin*.

### Responsive

```
Téléphone (< 640px)          Tablette (640-1024)           Ordinateur (> 1024)
┌──────────────┐             ┌────┬─────────────┐          ┌────┬───────────────┬────────┐
│   contenu    │             │nav │   contenu   │          │nav │ contenu       │ panneau│
├──────────────┤             │    │             │          │    │               │ annexe │
│ onglets bas  │             └────┴─────────────┘          └────┴───────────────┴────────┘
└──────────────┘
```

Téléphone d'abord. Onglets en bas sur téléphone, barre latérale à partir de la tablette, panneau annexe sur
ordinateur là où il apporte quelque chose (exemple : journée et classement côte à côte dans une ligue). Largeur de
lecture limitée sur ordinateur. Zones tactiles de 44 px minimum.

### Identité visuelle

On garde celle du mobile (`mobile/src/theme`) : fond `#080c12`, surfaces `#0f1520` / `#161e2e`, cyan `#00e5ff`,
or `#fbbf24`, couleurs par sport, polices Outfit et DM Mono chargées par Next.js. Corrections fondées sur WCAG AA :

| Point | Mesure | Correction |
|---|---|---|
| `t3` `#4b5e78` | 2,96:1 sur le fond, 2,52:1 sur les cartes | Teinte éclaircie à au moins 4,5:1 pour le texte ; teinte actuelle gardée pour bordures et décor |
| Rouge `#ef4444` sur cartes | 4,43:1 | Légèrement éclairci pour les petits textes |
| Tailles 10 et 11 px | Trop petites sur le web | 12 px minimum, en `rem` |

Ajouts web : focus clavier visible (contour cyan), respect de `prefers-reduced-motion`.

### Partage de code avec le mobile

Des libs NX communes, consommées par le web et par le mobile :
- les types (aujourd'hui `mobile/src/types`) ;
- le client API généré depuis le Swagger (aujourd'hui `mobile/src/api/generated`), utilisé côté serveur sur le web ;
- le dictionnaire i18n français ;
- les fonctions d'affichage pures (`dateFormat`, `competition-labels`, `predictionFormat`).

Le mobile est modifié pour importer depuis ces libs. Aucun composant d'interface n'est partagé.

### Outillage

Prérequis à l'implémentation : un skill `/web-impl` dans `.claude/commands/`, créé avec skill-creator. Il donne une
méthode et ne contient pas de syntaxe d'API : relever le projet, lire la doc de la version de Next.js installée,
planifier serveur et client, coder, relire avec une liste de bonnes pratiques, vérifier. Il porte les règles du
projet : BFF et contrôle de session partout, client API seulement côté serveur, textes en français, téléphone
d'abord, vérification visuelle obligatoire à largeur téléphone et desktop. Le skill `frontend-design` sert à la
mise en page desktop, à la typographie et aux textes, dans les limites de l'identité gardée.

## Laissé au constructeur

- Le découpage en tickets : prérequis (t3.small, `/web-impl`, libs partagées), socle (app NX, session, connexion,
  déploiement), puis les écrans par groupes, puis les trois améliorations.
- Le découpage serveur / client de chaque écran.
- Le choix de la librairie de style, à condition de reprendre les jetons du thème mobile.
- Le contenu exact du manifeste PWA et des icônes (dérivées du logo existant).
- La protection CSRF au-delà de `SameSite=Lax`, en suivant la doc de la version installée.
- Les limites mémoire du compose une fois en t3.small.
