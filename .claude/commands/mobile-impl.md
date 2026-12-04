# /mobile-impl — Couche mobile React Native

Invoqué par `/implement` en **Phase 5**, après le backend.
Composants atomic fine → `/mobile-ui`. Mockups from-scratch → `mobile-ui-designer`.

## Structure

```
mobile/src/
├── screens/                <Feature>Screen.tsx
├── components/
│   ├── atoms/              autonomes, props primitifs
│   ├── molecules/          composent des atoms
│   └── organisms/          composent des molecules
├── services/               <feature>.service.ts → utilise apiService
├── hooks/                  use<Feature>.ts
├── types/                  types propres à React Native ; DTOs → @matchflair/shared-types (Phase 3)
└── config/api.config.ts    endpoints centralisés
```

## Règles

1. **Tous les appels HTTP via `apiService`** — jamais `axios`/`fetch` brut.
2. **Endpoints dans `api.config.ts`** — jamais d'URL inline.
3. **Base URL via `__DEV__`** — dev `localhost:3000` (`10.0.2.2` sur émulateur Android), prod dans `api.config.ts`. Pas de hardcode ailleurs.
4. **Atomic strict** : atom → pas de service/nav ; molecule → reçoit handlers ; organism → fetching simple ou hooks ; screen → orchestre.
5. **Types DTO** synchronisés en Phase 3 (Contrat), pas d'extension silencieuse.

## Assets locaux — priorité absolue

- **Logos compétitions** : toujours passer `externalId` (code football-data.org : `WC`, `CL`, `PL`…) à `CompLogo`. L'asset SVG local prime sur `logoUrl` distant — ne jamais passer `externalId={null}` si le champ est disponible dans les données. Vérifier que le contrat API inclut bien `externalId` sur l'objet competition avant d'implémenter.
- **Avatars** : utiliser `AvatarContext` pour l'utilisateur courant, jamais reconstruire le lookup localement.

## Pièges

- **Endpoints bulk `?ids=`** : chunker par 50, `Promise.all`, merger via `Object.assign({}, ...results)`. Jamais `.catch(() => {})` nu — toujours `.catch(() => ({} as ReturnType))`.
- **Permissions Android** (Vibration, caméra, notifs) : déclaration dans `AndroidManifest.xml` + rebuild APK complet (reload Metro ne suffit pas). Crash runtime sinon.
- **Emojis Android** : `lineHeight` ≥ `fontSize × 1.4` sur Text avec emoji, sinon clip (`includeFontPadding: true` par défaut).
- **Pas de slug brut affiché** (`ufc`, `pl`) — mapping centralisé ou helper capitalisation.
- **Presence** : `wake/sleep` centralisés dans `App.tsx`, pas appelés depuis d'autres écrans.

## Vérification visuelle obligatoire (BLOQUANT)

> `tsc --noEmit` qui passe ≠ UI fonctionnelle. Aucun écran livré sans observation sur device.

1. **Lister tous les écrans cités** dans les CA (explicites ET implicites — un écran non modifié mais affecté par la donnée modifiée est dans le scope).
2. **Pour chaque écran** : lancer l'app (`make start-backend-local` puis `make android`), demander à l'utilisateur de naviguer jusqu'à l'écran, puis capturer et lire (voir « Outillage »). Vérifier :
   - Pas de texte/chip tronqué (emojis Android).
   - Pas de slug brut.
   - Pas de spinner infini ni zone vide silencieuse.
   - Pas de crash sur back, refresh, edge cases.
   - **Libellés** : conformes à la section `## Libellés` du ticket ; chaque mot a un seul sens à l'écran ; aucun libellé ne contredit un autre élément visible (ex. « Non joué » sous « TERMINÉ »).
   - **Vraisemblance des données** : chiffres cohérents avec la réalité sportive (ex. Serie A = 380 matchs, 10 par journée ; un total ou une journée incomplète = anomalie data à signaler).
   - **Vérifier sur Android** si l'écran a été testé sur iOS (engines de rendu non équivalents).
3. **Joindre capture ou description** + verdict `✅ Conforme` / `❌ Anomalie : <description>`.

### Outillage (émulateur Android)

```bash
adb devices                                               # emulator-5554 doit être listé
adb exec-out screencap -p > <scratchpad>/<ecran>.png      # puis lire l'image (Read)
adb logcat -d -t 400 | grep -E "ReactNativeJS|AndroidRuntime|FATAL"   # erreurs JS / crash
```

Lecture seule : ne pas utiliser `adb shell input` (taps, saisie) sans accord explicite de l'utilisateur.

### Anti-patterns
- "`tsc` passe → ✅ Terminé." ❌
- "L'écran modifié est OK, j'ai pas regardé les autres." ❌
- "Le bug existait déjà, hors scope." ❌ — si l'écran est cité dans les CA, son état visuel est dans le scope.

### Si inspection impossible
**NE PAS marquer ✅ Terminé.** Écrire :
> ⚠️ **NON VÉRIFIÉ VISUELLEMENT** — raison : `<…>`. Reprendre avant clôture.

## Sortie de phase

- Écrans + navigation câblés.
- Services + types DTO conformes au contrat de Phase 3.
- `pnpm --filter mobile tsc --noEmit` passe.
- Chaque écran des CA observé sur device, captures jointes ou anomalie documentée.
