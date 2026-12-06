# ADR-024 — Adresse email vérifiée par un code à 6 chiffres avant activation du compte

- **Statut :** Accepté (rétroactif — décisions utilisateur écrites dans US-081)
- **Date :** 2026-12-01 (`15ae0a3`)
- **Décideurs :** utilisateur
- **Décisions liées :** ADR-003

## Contexte

Depuis l'écran unique de connexion (US-080), n'importe qui pouvait créer un compte avec l'adresse d'un tiers.

## Décision

Compte email créé inactif, sans jetons ; code à 6 chiffres envoyé par email (Brevo, offre gratuite de 300 emails par
jour) ; jetons émis seulement après validation. Comptes Google et Microsoft considérés vérifiés.

## Options écartées (US-081)

- Lien de confirmation : liens profonds Android et iOS, page web et HTTPS nécessaires ; plus lourd pour le même
  résultat.
- Accès limité avant vérification : règles de blocage dispersées dans l'app, plus de bugs possibles.

## Conséquences

- **Négatives constatées :** compteur d'essais non atomique (BUG-027) ; connexion sociale sur un compte email non
  vérifié (BUG-028) ; aucune limite de débit, ce qui expose le quota Brevo (US-082).

## Références

US-080, US-081, US-082, BUG-027, BUG-028.
