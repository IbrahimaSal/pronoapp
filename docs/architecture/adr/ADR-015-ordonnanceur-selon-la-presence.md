# ADR-015 — Ordonnanceur selon la présence des joueurs (veille et activité)

- **Statut :** Déprécié (2026-06-30, `82cd606` : « supprimer le mode sleep — polling livescore toujours actif »)
- **Date :** 2026-05-23 (`7836564`, US-029)
- **Décideurs :** utilisateur
- **Décisions liées :** ADR-011, ADR-018

## Contexte

AllSports facture au volume d'appels. Le rapport du 2026-05-23 chiffre 3 170 appels par jour si le direct interroge
le fournisseur toutes les 30 s en continu, dont 91 % pour le direct.

## Décision

Le mobile signale sa présence (`POST /api/presence/wake` toutes les 30 s au premier plan, `sleep` en arrière-plan) ;
l'API écrit une clé Redis `worker:presence:active` (durée 120 s) ; le data-service lit cette clé :
- activité : direct toutes les 30 s, synchronisation du jour et résolution des matchs bloqués toutes les 10 min ;
- veille : direct coupé, synchronisations une fois par heure.

Effet chiffré à l'époque : 570 appels par jour pour 4 h d'activité (−82 %), soit 18 USD par mois d'économie.

## Pourquoi déprécié

Le commit de retrait ne donne pas de raison. **Analyse** (à confirmer) : depuis ADR-018, football-data.org est
gratuit avec une limite par minute et non par jour ; l'économie n'avait plus d'objet, et la veille retardait la
détection des matchs commencés.

## Conséquences actuelles

Vestige : le mobile envoie toujours le signal de présence toutes les 30 s (`mobile/src/app/App.tsx`), l'API écrit
toujours la clé, le data-service déclare `PresenceService` sans que l'ordonnanceur ne le lise (DETTE-005).

## Références

US-029, rapport `couts-infra-pronoapp-2026-05-23.html`, commits `7836564`, `82cd606`, BUG-024.
