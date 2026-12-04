# /web-impl — Couche web Next.js

Invoqué par `/implement` en **Phase 5 bis**, après le backend, pour tout ticket qui touche l'app web.
Mise en page desktop, typographie et textes → `frontend-design`, dans les limites de l'identité du mobile.

Ce skill donne une méthode et des règles, **jamais de syntaxe d'API** : Next.js change vite et la version installée
diffère de ce que tu crois savoir.

## Méthode

1. **Relever le projet**, en lectures parallèles : version réelle de Next.js (`package.json` du paquet `next` résolu
   depuis le dossier de l'app, pas depuis la racine du monorepo), `AGENTS.md` de l'app, `next.config`, structure du
   routeur, et ce qui existe déjà : accès à la session, client API serveur, i18n, thème, composants de gabarit.
   Réutiliser avant de créer.
2. **Lire la doc de la version installée** pour chaque API du plan, une fois par ticket : `node_modules/next/dist/docs/`,
   en partant de l'index `llms.txt` (`grep -i <sujet>`) et en ne lisant que les sections utiles. Points d'entrée
   fréquents : guides `server-and-client-boundary`, `data-security`, `authentication`, `forms`, `server-actions` ;
   erreurs dans `messages/`. Respecter les dépréciations. Si `dist/docs` est absent : doc en ligne, en signalant
   l'écart de version. Citer dans le compte rendu les pages lues.
3. **Planifier, avant de coder**, un tableau par écran : route, partie serveur (lectures), parties client (seulement
   l'interactif), écritures (Server Actions), états chargement / erreur / introuvable, CA couverts. Pour une page
   protégée, choisir où se fait la redirection d'après le guide d'authentification installé, puis constater le code
   HTTP réel sans session (en 16.5 avec Cache Components, une redirection depuis la page part après un 200 ; un vrai
   307 passe par le proxy).
4. **Coder** un écran à la fois.
5. **Relire le diff** avec les règles du projet et les bonnes pratiques ci-dessous. Chaque écart corrigé ou justifié
   par écrit.
6. **Vérifier** avec les scripts de l'app : typage (si les types de routes générés manquent, la doc `cli` indique
   comment les produire, `next typegen` en 16.5), lint, tests, build de production, puis gate visuelle sur ce build.

## Règles du projet

- **BFF** : les jetons de l'API restent côté serveur (session Redis, clés `web:session:<id>`). Le navigateur ne
  reçoit qu'un cookie opaque `httpOnly`, `Secure`, `SameSite=Lax`.
- **Session vérifiée en première instruction** de chaque Server Action et de chaque Route Handler, même si la page
  est protégée : une action est un endpoint POST appelable sans passer par la page.
- **Client API généré utilisé seulement côté serveur**, à travers la couche d'accès existante (session +
  renouvellement unique du jeton). Jamais importé dans une page ni dans un composant client.
- **URL fournie par le client** (ex. `retour` après connexion) : encodée, et suivie seulement si c'est un chemin
  interne (un seul `/` en tête). Sinon, n'importe quel site peut servir de destination.
- **Textes en français** via le dictionnaire i18n partagé. Aucun texte en dur, aucun slug brut affiché.
- **Téléphone d'abord** : < 640 px, 640-1024 px, > 1024 px ; zones tactiles de 44 px ; tailles en `rem`, 12 px
  minimum.
- **Identité du mobile** (`mobile/src/theme`) avec les corrections WCAG AA : texte à 4,5:1 minimum, focus cyan,
  `prefers-reduced-motion` respecté. Styles via les jetons du thème.
- **Heures en `Europe/Paris`**, fuseau explicite au serveur comme au client (le serveur tourne en UTC).
- **pnpm uniquement**. La doc Next.js écrit `npx` : traduire en `pnpm exec` (binaire du projet) ou `pnpm dlx`
  (outil ponctuel). Jamais `npx`.
- **Fichiers générés par les outils** (bloc géré de `AGENTS.md`, types de routes) : suivre la convention du dépôt,
  ne pas les supprimer d'un diff.

## Bonnes pratiques (relecture obligatoire, étape 5)

| # | Règle | Pourquoi | Signe d'écart |
|---|---|---|---|
| 1 | Lectures dans les Server Components | Page remplie dès le premier rendu | Données chargées dans un effet client |
| 2 | Requêtes indépendantes en parallèle | Les latences s'additionnent sinon | `await` successifs sans dépendance |
| 3 | Composants client aux feuilles de l'arbre | Moins de JS sur téléphone | Directive client sur une page, un layout, un gros conteneur |
| 4 | Props serveur → client minimales | Tout ce qui traverse finit dans le HTML | Objet API entier passé en prop |
| 5 | Modules serveur marqués serveur seulement | Un import client casse le build au lieu de fuir | Module Redis / client API sans marque |
| 6 | Aucun secret dans une variable publique | Les variables publiques sont copiées dans le JS | Préfixe public sur une valeur sensible |
| 7 | Entrées validées côté serveur | Le client envoie ce qu'il veut | Champ de formulaire utilisé tel quel |
| 8 | Retours d'action contrôlés | Message métier clair, rien de brut | Exception ou réponse API renvoyée telle quelle |
| 9 | Données rafraîchies après écriture | Écran périmé sinon | Écriture sans revalidation |
| 10 | Données d'un joueur jamais en cache partagé | Fuite entre joueurs | Cache sur une lecture qui dépend de la session |
| 11 | États chargement, erreur, introuvable par route | Ni spinner infini ni écran blanc | Route sans ces états |
| 12 | Imports directs, pas de fichiers « barrel » côté client | Poids du bundle | Import depuis un `index` de lib volumineuse |
| 13 | Composants lourds chargés en différé | Premier rendu léger | Socket, graphique importés statiquement |
| 14 | Rendu identique serveur / client | Erreur d'hydratation (BUG-016) | `Date.now()`, aléatoire ou date sans fuseau au rendu |
| 15 | Images et polices par les composants Next.js | Poids, décalage de mise en page | `<img>` brut, police par `<link>` |
| 16 | HTML sémantique, labels, focus visible | Clavier et lecteurs d'écran | `div` cliquable, champ sans label, contour supprimé |
| 17 | Formulaire avec état d'attente, sans double envoi | Réseau lent sur téléphone | Bouton sans état pending |
| 18 | Pas de largeur fixe au-delà de 320 px | Débordement sur téléphone | Largeur en px, `nowrap` sans repli |

## Vérification visuelle obligatoire (BLOQUANT)

> Protocole, critères de lecture (libellés, slugs, spinners, vraisemblance des données), anti-patterns et cas
> « Si inspection impossible » : **cf. `/mobile-impl` § Vérification visuelle**. Ce qui suit est propre au web.

1. **Deux largeurs par écran des CA** : 360 px et 1440 px, page entière, sur le build de production.
2. **Outil** : Playwright via `pnpm dlx` avec le Chrome installé (`--channel chrome`, aucun navigateur à télécharger),
   options vérifiées avec `--help` de la version utilisée :

```bash
pnpm dlx playwright@<version> screenshot --channel chrome --full-page --timezone Europe/Paris --lang fr-FR \
  --wait-for-selector <élément du contenu final> --viewport-size "360, 800" <url> <scratchpad>/<ecran>-360.png
```

   Sans `--wait-for-selector`, le streaming donne une capture du squelette de chargement. **Page protégée** :
   `--load-storage <scratchpad>/session.json`, fichier obtenu par une connexion de l'utilisateur
   (`playwright open --save-storage`) ou, en dev avec une session connue, écrit à la main (format « storage
   state » de Playwright : cookie `httpOnly`, domaine `localhost`). Il reste dans le scratchpad, jamais dans le dépôt.
3. **Critères propres au web** : à 360 px, aucun défilement horizontal ni texte coupé ; à 1440 px, pas un téléphone
   étiré (largeur de lecture, barre latérale, panneau annexe si prévu).
4. **Verdict par écran et par largeur** : `✅ Conforme` seulement si les deux largeurs le sont, sinon
   `❌ Anomalie : <description>`. Capture impossible → `⚠️ NON VÉRIFIÉ VISUELLEMENT` (cf. `/mobile-impl`).

## Sortie de phase

- Étapes 1 à 6 faites : plan serveur / client, pages de doc citées, relecture écrite, typage / lint / tests / build.
- `git diff | grep npx` vide ; aucun jeton ni client API dans un fichier client du diff.
- Chaque écran des CA capturé à 360 et 1440 px, verdicts écrits.
