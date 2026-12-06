# ADR-028 — Types, i18n et formats partagés entre le web et le mobile

- **Statut :** Accepté (rétroactif — documenté dans US-098)
- **Date :** 2026-12-04 (`a547c73`)
- **Décideurs :** utilisateur
- **Décisions liées :** ADR-001, ADR-027

## Contexte

Le web avait besoin des types de l'API, du dictionnaire français et des formats d'affichage du mobile. Les recopier
aurait créé deux sources à tenir alignées ; les types étaient déjà recopiés à la main depuis l'API.

## Décision

Trois libs NX : `@matchflair/shared-types` (contrats de l'API), `@matchflair/i18n` (textes français),
`@matchflair/format` (dates avec fuseau explicite, libellés, pronostics). Ce qui dépend de React Native reste dans le
mobile. **Client API généré : hors périmètre** (le client existant couvrait 13 routes sur 83 et n'était importé nulle
part).

## Conséquences

- **Positives :** une règle d'affichage corrigée une fois vaut pour les deux clients (ex. BUG-029, fusion des bonus).
- **Négatives :** les types restent écrits à la main ; rien ne garantit qu'ils correspondent à ce que l'API envoie
  (contrôle manuel en Phase 3 de `/implement`).

## Conditions de réévaluation

- Écarts répétés entre types et réponses de l'API : envisager un client généré depuis le Swagger.

## Références

US-098, `libs/shared/`.
