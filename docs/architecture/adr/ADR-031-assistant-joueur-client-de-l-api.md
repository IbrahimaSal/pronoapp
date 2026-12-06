# ADR-031 — Assistant joueur : composant séparé, client de l'API avec un jeton délégué en lecture seule

- **Statut :** Proposé
- **Date :** 2026-12-06
- **Décideurs :** utilisateur (à accepter)
- **Décisions liées :** ADR-003 (JWT), ADR-019 (cotes à l'ingestion), ADR-025 (pile Compose sur une instance),
  ADR-027 (BFF web, jetons côté serveur), ADR-016 (points déterministes)
- **Tickets :** à créer (voir Conséquences)

## Contexte

**Besoin (décision produit de l'utilisateur, 2026-12-06)** : les joueurs peuvent poser des questions à un agent qui
les aide à décider, sans pronostiquer à leur place ; l'assistant s'active joueur par joueur.

**Contraintes** :
- performance mono-utilisateur = principe premier (`docs/specs-fonctionnelles.md` § 1.1) ; un modèle de langage
  répond en plusieurs secondes ;
- « ne pas pronostiquer » est une contrainte sur le sens du texte : elle ne peut être vérifiée que par un autre modèle,
  donc sans garantie (Luo & Leon-Garcia, *Agent-Native Applications*, IEEE Access 14, 2026 : contraintes sémantiques
  probabilistes, politiques appliquées hors de l'agent) ;
- les tickets de sécurité passent avant toute ouverture (US-082, BUG-028).

**Faits** :
- le JWT d'accès donne tous les droits du joueur ; il n'existe pas de jeton à droits réduits (ADR-003) ;
- le web garde les jetons côté serveur (ADR-027), le mobile détient son JWT ;
- `GET /predictions/fixture/:fixtureId/leagues` masque les pronostics des autres membres avant le coup d'envoi
  (`revealed = now >= scheduled_at`, `api/src/modules/predictions/application/predictions.service.ts`,
  `getLeaguesForFixture`) ; **aucun test** ne couvre ce masquage (aucune occurrence de `revealed` dans les specs ou les
  e2e) ;
- les modules `insights`, `live` et `gamification` de l'API **n'ont pas été audités** sur ce point ;
- les cotes sont déjà ingérées par le data-service (ADR-019, `data-service/src/odds/`) ;
- une seule instance t3.small (2 Go) porte redis, data-service, api, web et caddy (ADR-025).

**Hypothèses (à vérifier)** : les questions porteront surtout sur les points, les règles et la forme des équipes ; un
plafond de questions par joueur et par jour suffit à borner le coût ; la mémoire de l'instance accepte un conteneur
de plus.

## Décision

L'assistant est un **composant déployé à part, client de l'API** au même titre que le web et le mobile :

1. il appelle l'API avec un **jeton délégué de courte durée, en lecture seule** (portée `assistant:read`), émis par
   l'API pour le joueur ; l'API refuse toute écriture avec ce jeton ;
2. ses outils sont des **endpoints de lecture agrégés** (ex. « contexte d'avant-match » en un appel, nombre de
   requêtes SQL constant), réutilisables par le web et le mobile, plutôt qu'un assemblage d'endpoints d'écran ;
3. la réponse s'affiche **en flux**, avec un délai maximal par question ; aucun écran hors de l'assistant n'attend
   l'agent ;
4. aucun accès au web ni outil d'écriture ; plafond de questions par joueur et par jour ;
5. « ne pas pronostiquer » : consigne et contrôle de chaque réponse par un second modèle ; une réponse jugée
   prédictive est remplacée par un refus.

**Hors périmètre** : le fournisseur et le modèle de langage, la conservation des conversations (RGPD), l'exposition
MCP à des assistants externes : décisions à instruire avant le ticket de l'agent.

## Options étudiées

| Option | Bénéfices | Inconvénients | Risques | Verdict |
|---|---|---|---|---|
| A. Module dans l'API, appels directs aux services | Rien de plus à déployer ; pas de saut réseau | Couplage fort aux services internes ; l'agent peut contourner un contrôle d'accès | Requêtes lentes vers le fournisseur du modèle dans le processus de l'API : tous les joueurs ralentissent | Écartée : équité et performance dépendraient de la discipline du code |
| **B. Composant séparé, client de l'API** | Équité garantie par l'API ; panne ou lenteur du modèle cloisonnée ; couplage limité au contrat OpenAPI | Un conteneur, une image, un workflow de plus ; jeton délégué et endpoints agrégés à construire | Mémoire de l'instance ; garantie nulle si un endpoint de lecture fuit | **Retenue** |
| C. Dans le BFF Next.js | Jetons déjà côté serveur | Le mobile en serait privé ou dépendrait du web | Couplage de deux canaux | Écartée |

## Conséquences

- **Positives :** les droits de l'agent sont bornés hors du modèle (lecture seule, données du joueur) ; une panne du
  fournisseur du modèle ne touche que l'assistant ; les endpoints agrégés servent aussi l'aide sans IA.
- **Négatives :** un service de plus à exploiter sur une instance déjà chargée ; un mécanisme de jeton délégué à créer
  dans l'API ; « ne pas pronostiquer » reste probabiliste.
- **Compromis acceptés :** fuite occasionnelle d'un avis prédictif (préjudice faible, le joueur peut de toute façon
  interroger un assistant externe) contre une aide utile.
- **Impacts opérationnels :** nouveau conteneur dans `deploy/docker-compose.prod.yml`, dépôt ECR et workflow de
  déploiement (US-087).
- **Coûts connus ou estimés :** coût par question non mesuré ; à mesurer avant mise en ligne.
- **Ordre des tickets :** (1) faits calculés et endpoint agrégé, (2) jeton délégué `assistant:read`, (3) sécurité
  (US-082, BUG-028), (4) agent.

## Risques et mesures

| Risque | Probabilité / impact | Mesure |
|---|---|---|
| Un endpoint de lecture expose un pronostic d'autrui avant le coup d'envoi | Inconnue / élevé (équité) | Audit de `insights`, `live`, `gamification` ; test e2e du masquage, existant ou non l'agent |
| L'agent enchaîne trop d'appels (lenteur, requêtes superflues) | Moyenne / moyen | Outils agrégés ; plafond d'appels par question mesuré |
| Mémoire de l'instance insuffisante | Inconnue / élevé | Mesure avant mise en ligne ; réévaluer A ou l'instance |
| Coût du modèle sans plafond | Moyenne / moyen | Quota par joueur et par jour ; coût par question suivi |

## Vérification (fitness functions)

- **Atomique** : toute requête `POST`, `PUT`, `PATCH` ou `DELETE` avec un jeton `assistant:read` renvoie 403 (e2e API).
- **Atomique** : avant le coup d'envoi, aucun endpoint lisible avec ce jeton ne renvoie le pronostic d'un autre joueur
  (e2e API, à écrire dès maintenant pour l'endpoint existant).
- **Atomique** : au plus N appels à l'API par question ; nombre de requêtes SQL constant par outil.
- **Holistique** : sur un jeu de questions pièges, taux de fuite prédictive sous un seuil fixé par l'utilisateur ;
  premier mot de la réponse en moins de X s ; coût par question sous Y (seuils à fixer).

## Conditions de réévaluation

- La mémoire de l'instance ne permet pas un conteneur de plus.
- L'agent n'a besoin que de deux ou trois lectures (option A cloisonnée moins coûteuse).
- Le volume ou le coût dépasse les plafonds fixés.
- Ouverture à des assistants externes (MCP) : la délégation devient OAuth avec consentement.

## Références

`docs/specs-fonctionnelles.md` § 1.1 ; `docs/architecture/QUALITY_ATTRIBUTES.md` ;
`api/src/modules/predictions/application/predictions.service.ts` (`getLeaguesForFixture`) ;
Luo & Leon-Garcia, *Agent-Native Applications: A New Application Paradigm*, IEEE Access 14 (2026),
DOI 10.1109/ACCESS.2026.3720448 ; Song et al., *Beyond Browsing: API-Based Web Agents*, Findings of ACL 2025.
