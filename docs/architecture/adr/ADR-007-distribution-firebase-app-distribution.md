# ADR-007 — Distribution de l'app aux testeurs par Firebase App Distribution

- **Statut :** Remplacé par ADR-026
- **Date :** 2026-02-11 (`b51fc8b`, `9f1d0ed`)
- **Décideurs :** utilisateur

## Contexte

Faire installer l'app Android à des testeurs sans passer par les stores.

## Décision

APK signé construit par GitHub Actions à chaque push sur `main` touchant `mobile/`, envoyé à Firebase App
Distribution (groupe « testers »). Raisons écrites dans la ROADMAP : gratuit, iOS et Android, sans store. Publication
sur les stores prévue en phase 2.

## Conséquences

- Remplacée en décembre 2026 par la publication Google Play (AAB signé exigé, ADR-026).
- Vestige : le plugin Gradle `firebase-appdistribution` est encore appliqué (US-093).

## Références

`ROADMAP.md`, `.github/workflows/deploy-mobile.yml` (historique), US-089, US-093.
