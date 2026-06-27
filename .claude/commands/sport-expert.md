# /sport-expert — Routeur de domaine sport

Ne contient **aucune connaissance sport métier**. Sert uniquement à router vers le bon expert sport selon le ticket en cours.

Invoqué automatiquement par `/implement` dès qu'un ticket touche un module sport (ingestion data, affichage compétitions/matchs, scoring sur données externes).

---

## Sports actifs / en pause

| Sport | Statut | Provider actuel | Skill à invoquer |
|---|---|---|---|
| Football | ✅ Actif | football-data.org v4 (freemium) | `/football-expert` |
| Basketball | ⏸️ En pause (V1) | — | aucun |
| Tennis | ⏸️ En pause (V1) | — | aucun |

---

## Procédure de routing

1. **Identifie le(s) sport(s)** mentionné(s) dans le ticket (CA, modules, contexte).
2. **Vérifie le statut** dans le tableau ci-dessus.
3. Pour chaque sport :
   - **Actif** → invoquer le skill expert correspondant. Inclure dans le ticket le nom du provider en clair (ex: « provider: football-data.org v4 freemium »).
   - **En pause** → **STOP**. Demander explicitement à l'utilisateur :
     > « Le sport `{sport}` est marqué en pause pour la V1 (aucun provider actif). Souhaites-tu malgré tout l'implémenter, ou revoir le ticket ? »
   - Ne reprendre que sur confirmation explicite.

---

## Règles absolues

- **NE JAMAIS invoquer `/sport-data-allsports-archive`** en mode `/implement`. C'est une archive read-only conservée pour comprendre les `external_id` AllSports encore en base et pour l'historique projet.
- **NE JAMAIS supposer un provider implicite.** Si le ticket dit « ingestion foot » sans préciser, le provider est celui du tableau ci-dessus (football-data.org).
- **NE JAMAIS implémenter une feature qui n'existe pas chez le provider actif.** L'expert sport doit avoir un tableau « ce qui N'EST PAS dispo » — relis-le avant d'écrire la moindre ligne.
- Si une feature demandée n'existe pas dans le provider actif, **STOP** et demander à l'utilisateur s'il veut :
  - Supprimer la feature du ticket,
  - Changer de provider (créer une US dédiée),
  - Ou implémenter un fallback explicite.

---

## Historique des changements de provider

| Sport | Provider sortant | Provider entrant | Date | Raison |
|---|---|---|---|---|
| Football | AllSports API v2 | football-data.org v4 | 2026-06-23 | Coût (AllSports gratuit 15j seulement) |
| Basketball | AllSports API v2 | (aucun, en pause) | 2026-06-23 | Périmètre V1 réduit |
| Tennis | AllSports API v2 | (aucun, en pause) | 2026-06-23 | Périmètre V1 réduit |

Quand on réactive un sport, mettre à jour ce tableau **et** le tableau « Sports actifs / en pause » dans la même PR.

---

## Quand créer un nouveau `/<sport>-expert`

- Un nouveau sport est ajouté au périmètre (ex: rugby, hockey).
- Le provider d'un sport actif change (ex: foot passe de football-data.org à api-sports). Dans ce cas : **archiver l'ancien** (header lecture seule comme `/sport-data-allsports-archive`) et écrire le nouveau à partir d'appels réels testés contre le nouveau provider.

Un expert sport doit toujours contenir, au minimum :
- Provider, base URL, auth, plan, emplacement de la clé dans `.env`
- Rate limit observé
- Liste exhaustive des endpoints utilisables
- Structure de réponse pour chaque endpoint (champs disponibles)
- **Tableau "Ce qui N'EST PAS disponible"** — critique pour éviter les features impossibles
- Pièges connus (typos API, polymorphismes, valeurs spéciales)
- Snippets de mapping vers les modèles internes du data-service
