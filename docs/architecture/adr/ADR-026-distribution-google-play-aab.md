# ADR-026 — Distribution Android par Google Play (AAB signé)

- **Statut :** Accepté (rétroactif — documenté dans US-089 et US-090)
- **Date :** 2026-12-03 (`1fcc6b5`, `ceeb7f8`)
- **Décideurs :** utilisateur
- **Décisions liées :** remplace ADR-007

## Contexte

Rendre l'app installable par tous, pas seulement par des testeurs.

## Décision

Publication sur Google Play : AAB signé avec Play App Signing, `versionCode` incrémenté à chaque publication, API
36 ciblée, production en HTTPS (`api.matchflair.app`, `live.matchflair.app`), trafic en clair interdit. Page de
téléchargement sur `matchflair.app`. iOS différé (FREE-005 : build sur appareil personnel, sans programme payant).

## Conséquences

- **Négatives :** le workflow mobile produit un AAB en artefact mais ne publie rien ; plugin Firebase encore présent
  (US-093) ; empreintes SHA-1 de Play à déclarer pour la connexion Google.

## Références

US-089, US-090, US-093, FREE-004, FREE-005.
