# RETOURS-001 — Retours US-001

## RETOUR-001-A — Flèche retour AdminCompetitionsScreen inopérante / mal positionnée (Android)

**Sévérité** : 🟠 Majeur  
**Module(s)** : `mobile/src/screens/AdminCompetitionsScreen.tsx`  
**Statut** : ✅ Corrigé

**Comportement observé** : La flèche `‹` en haut à gauche de l'écran ne répond pas au tap, et le bouton semble positionné trop haut (chevauchement avec la status bar Android).

**Comportement attendu** : Tap sur `‹` → retour à l'écran précédent. Bouton clairement dans la zone tappable sous la status bar.

**Cause identifiée** : `SafeAreaView` de React Native core ne gère pas le padding status bar sur Android. Le header démarre à y=0 de la SafeAreaView, mais Android ne l'inset pas automatiquement — le bouton se retrouve partiellement sous la status bar (zone non tappable). De plus `navigation.goBack()` peut échouer silencieusement si le back stack est vide à ce niveau.

**Fix proposé** :
- Remplacer `SafeAreaView` de `react-native` par celui de `react-native-safe-area-context` (déjà dans le projet via React Navigation)
- Ou ajouter `paddingTop: StatusBar.currentHeight` sur le container Android
- Vérifier que la navigation vers cet écran empile bien dans le stack (pas de `navigation.reset`)

---

## RETOUR-001-B — Recherche de compétitions sans résultats (clé API manquante)

**Sévérité** : 🔴 Critique  
**Module(s)** : `api/src/modules/admin/admin-competitions.service.ts`, `api/.env`  
**Statut** : ✅ Corrigé

**Comportement observé** : La recherche ne retourne aucun résultat quelle que soit la saisie.

**Comportement attendu** : Résultats AllSports filtrés affichés avec badges EN COURS / À VENIR.

**Cause identifiée** : Le service attend `ALLSPORTS_FOOTBALL_KEY` et `ALLSPORTS_KEY` dans l'env, mais le `.env` racine ne contient que `ALLSPORTS_API_KEY`. Les clés retournent une chaîne vide → AllSports retourne une erreur 401 ou une liste vide → la recherche renvoie `[]`.

**Fix proposé** :
- Ajouter dans `api/.env` :
  ```
  ALLSPORTS_FOOTBALL_KEY=<clé football AllSports>
  ALLSPORTS_KEY=<clé multi-sports AllSports>
  ```
- Ou renommer les variables dans `AdminCompetitionsService.apiKey()` pour matcher `ALLSPORTS_API_KEY` si une seule clé est utilisée pour tous les sports

---

## RETOUR-001-C — Dates de saison identiques (début = fin) dans les résultats de recherche

**Sévérité** : 🟠 Majeur  
**Module(s)** : `api/src/modules/admin/admin-competitions.service.ts`  
**Statut** : ✅ Corrigé

**Comportement observé** : Les résultats affichent "2026-05-17 → 2026-05-17" (début = fin = aujourd'hui).

**Comportement attendu** : Dates couvrant la vraie plage de la saison courante (ex: "2025-08 → 2026-05").

**Cause identifiée** : La requête `met=Fixtures` utilise `from: today` — seuls les matchs à partir d'aujourd'hui sont retournés. Si la compétition n'a qu'un ou quelques matchs programmés ce jour, `seasonStart` et `seasonEnd` convergent vers la même date.

**Fix** : Élargir le `from` à l'équivalent du début de saison par sport (août N-1 pour le football, octobre N-1 pour le basketball) pour couvrir les fixtures déjà joués et reconstruire la plage réelle.

---

## RETOUR-001-D — Dates de saison absentes de l'onglet Actives

**Sévérité** : 🟡 Mineur  
**Module(s)** : `mobile/src/screens/AdminCompetitionsScreen.tsx`  
**Statut** : ✅ Corrigé

**Comportement observé** : L'onglet Actives n'affiche pas les dates de début/fin de saison.

**Comportement attendu** : Chaque compétition active affiche `season_start → season_end` sous le nom, comme dans l'onglet Ajouter.

---

## RETOUR-001-E — Drapeaux pays manquants dans les résultats de recherche

**Sévérité** : 🟡 Mineur  
**Module(s)** : `mobile/src/screens/AdminCompetitionsScreen.tsx`  
**Statut** : ✅ Corrigé — drapeaux + noms FR + logos compétitions ajoutés

**Comportement observé** : Le pays s'affiche en texte brut (ex: "Germany").

**Comportement attendu** : Drapeau emoji + pays en français (ex: "🇩🇪 Allemagne").

**Notes** : Mapping statique pays → emoji drapeau + traduction FR pour les ~30 pays pertinents.

---

## RETOUR-001-F — Refonte écran Ajouter : navigation par catégories (remplace la recherche libre)

**Sévérité** : 🟠 Majeur  
**Module(s)** : `mobile/src/screens/AdminCompetitionsScreen.tsx`, `api/src/modules/admin/admin-competitions.service.ts`  
**Statut** : ✅ Corrigé

**Comportement observé** : L'onglet Ajouter propose uniquement une recherche texte libre — peu intuitif pour naviguer dans un catalogue de 500+ ligues.

**Comportement attendu** : Navigation structurée avec sections collapsibles par pays/scope + recherche libre en fallback.

### Critères réalisés
- [x] Backend : paramètre `quick=true` sur `GET /admin/competitions/search` — skip le fetch fixtures (1 appel API au lieu de N+1)
- [x] Sections collapsibles par sport : Football (9 sections pays/scope), Basketball (3), Tennis (3)
- [x] Chargement lazy par section : données chargées uniquement à l'ouverture, mises en cache
- [x] Recherche libre conservée en bas comme fallback (avec statuts EN_COURS / À_VENIR)
- [x] Changement de sport remet à zéro toutes les sections et le cache
- [x] Marquage DEJA_AJOUTEE propagé dans toutes les sections et la recherche libre simultanément

**Story points** : 5

---

## RETOUR-001-G — Noms des compétitions en anglais (traduction FR différée)

**Sévérité** : 🟡 Mineur  
**Module(s)** : `api/src/modules/admin/`, `mobile/src/screens/AdminCompetitionsScreen.tsx`  
**Statut** : 🔵 Différé (post-US-002)

**Comportement observé** : Les noms proviennent d'AllSports en anglais ("Bundesliga", "Champions League" — acceptable) mais aussi des noms génériques ("Austrian Football Bundesliga" au lieu de "Bundesliga Austria").

**Comportement attendu** : Noms francisés ou normalisés pour les compétitions clés (mapping statique pour ~20 compétitions majeures).

---

## RETOUR-001-H — Icônes des compétitions non affichées (logo fallback aux initiales)

**Sévérité** : 🟡 Mineur  
**Module(s)** : `mobile/src/screens/AdminCompetitionsScreen.tsx`  
**Statut** : 🔵 Différé (non-prioritaire)

**Comportement observé** : Les logos des compétitions (champ `logoUrl` venant d'AllSports) n'apparaissent pas dans l'écran admin — le composant `CompLogo` affiche les initiales à la place.

**Cause probable** : Les images AllSports (`https://apiv2.allsportsapi.com/logo/...`) peuvent nécessiter un header `Referer` ou avoir des restrictions CORS/hotlink. À investiguer en inspectant la requête réseau sur émulateur.

**Fix proposé** : Tester si l'URL est accessible directement. Si hotlink-protected, proxifier via le data-service ou utiliser des placeholders sportifs génériques.

**Story points** : 2

---

## RETOUR-001-I — Sections tennis : Roland Garros manquant, catégorisation Grand Chelems / Masters 1000

**Sévérité** : 🟡 Mineur  
**Module(s)** : `mobile/src/screens/AdminCompetitionsScreen.tsx`, `api/src/modules/admin/admin-competitions.service.ts`  
**Statut** : 🟢 Monté en ticket → **US-025**

**Comportement observé** :
- Section "Grand Chelems (Open)" : Australian Open, US Open visibles mais Roland Garros absent (`q='open'` ne le capture pas si AllSports le nomme "Roland Garros" sans "open")
- Section "Masters" : peu ou pas de résultats pour les ATP 1000 (`q='masters'` ne capture pas Indian Wells, Miami Open, Madrid Open…)
- Section "Tous les tournois" : affiche tous les tournois y compris les petits (ATP 250, Challengers…)

**Cause probable** : Les noms AllSports pour le tennis ne suivent pas une convention uniforme. Roland Garros n'inclut pas "open", les Masters 1000 s'appellent parfois "Open" (Miami Open, Madrid Open).

**Fix proposé** :
- Investiguer les noms exacts AllSports via l'endpoint `met=Leagues&sport=tennis`
- Construire une whitelist de `league_key` pour les 4 Grand Chelems (Australian Open, Roland Garros, Wimbledon, US Open)
- Construire une whitelist de `league_key` pour les ATP 1000 (Indian Wells, Miami, Monte-Carlo, Madrid, Rome, Canada, Cincinnati, Shanghai, Paris)
- Ajouter endpoint backend `GET /admin/competitions/search?sport=TENNIS&scope=GRAND_SLAM` basé sur whitelist

**Story points** : 3
