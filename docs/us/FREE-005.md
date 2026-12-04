# FREE-005 — Démonstration iOS sur appareil personnel (sans programme payant)

**Priorité** : P3
**Module(s)** : `mobile/ios/Mobile.xcodeproj`, `mobile/ios/Mobile/Info.plist`
**Statut** : 🔵 À faire
**Dépend de** : [FREE-003](./FREE-003.md)
**Story points** : 1
**Source** : plan d'action freelance (`dc/PLAN_ACTION_PROJETS.md`)

> En tant que candidat en entretien, je veux pouvoir sortir mon iPhone et montrer l'application qui tourne, afin de prouver que le produit existe au-delà des captures d'écran.

---

## Décision : TestFlight et l'App Store sont différés

| Option | Coût | Valeur pour une prise de mission |
|---|---|---|
| Apple Developer Program + TestFlight | 99 euros par an et 12 à 16 heures de configuration | Faible. Personne n'installe un TestFlight pendant un entretien |
| **Build local sur ton propre iPhone** | Gratuit, 1 heure | Suffisante. L'application est dans ta main, c'est tout ce qui compte d'ici janvier |

Un compte Apple personnel permet de signer et d'installer l'application sur ses propres appareils,
avec un certificat valable 7 jours, renouvelable par une nouvelle installation. Aucun paiement.

## Ce qui est à configurer

L'état actuel du projet iOS est resté à la valeur par défaut de React Native :

- `PRODUCT_BUNDLE_IDENTIFIER` vaut `org.reactjs.native.example.$(PRODUCT_NAME:rfc1034identifier)`
- aucune équipe de signature définie, `CODE_SIGN_STYLE` non positionné
- `CFBundleDisplayName` vaut `Mobile`
- pas de `GoogleService-Info.plist` : la connexion Google côté iOS n'est pas encore configurée,
  même si le reversed client id est déjà déclaré dans `CFBundleURLSchemes`, de même que le schéma MSAL
- `Podfile.lock` est présent, les pods sont déjà résolus

## Actions

- [ ] Changer l'identifiant de bundle pour `com.pronoapp.mobile` (aligné sur Android) ou une variante personnelle
- [ ] Sélectionner son équipe Apple personnelle dans Xcode, signature automatique
- [ ] Corriger `CFBundleDisplayName` en `PronoApp`
- [ ] `cd mobile/ios && pod install`
- [ ] Lancer sur l'appareil branché et vérifier le parcours complet
- [ ] Créer le client OAuth iOS côté Google Cloud si la connexion Google doit être démontrée,
      sinon utiliser la connexion email pour la démonstration
- [ ] Noter la limite des 7 jours : réinstaller la veille d'un entretien

## Critères d'acceptation

- [ ] L'application se lance sur un iPhone physique depuis Xcode
- [ ] Les écrans se chargent, ce qui valide au passage le HTTPS de [FREE-003](./FREE-003.md) : sans lui, App Transport Security bloque tout
- [ ] Au moins un parcours complet fonctionne : connexion, ligue, pronostic, score en direct
- [ ] Le nom affiché sous l'icône est `PronoApp`
