# Chapitre 1 — What Happens When There Are No “Best Practices”?

> **Source :** *Software Architecture: The Hard Parts*, chapitre 1, édition PDF fournie.  
> **Statut :** Étudié — validation finale à confirmer.  
> **Note :** synthèse de travail évolutive ; à enrichir au fil des exercices et échanges.

## 1. Contexte et objectif

Le chapitre pose une question fondamentale : comment prendre de bonnes décisions architecturales alors qu'il n'existe pas de « best practices » universelles ?

L'idée centrale est que les décisions dépendent du contexte : objectifs métier, contraintes techniques, taille de l'organisation, compétences, coûts, exigences de qualité et capacité d'exploitation. Une architecture est un ensemble de compromis, pas une recette universelle.

La notion d'architecture comme « ce qui est difficile à changer plus tard » sert de point de départ à la réflexion sur les décisions structurantes.

## 2. Idées principales du chapitre

### 2.1 Pas de recette universelle

Une solution adaptée à une grande organisation avec de nombreuses équipes et un fort volume peut être inutilement complexe pour une petite équipe et un produit encore jeune.

Il faut comprendre le problème, les contraintes et les conséquences avant de choisir une technologie ou un style architectural.

**Question d'architecte :** dans quelles conditions ce choix est-il pertinent, et à partir de quand devient-il inadapté ?

### 2.2 L'importance des données

Le chapitre distingue notamment :

- **Operational data** : données utilisées par les applications opérationnelles pour exécuter les activités métier, généralement associées aux traitements transactionnels.
- **Analytical data** : données utilisées pour l'analyse, le reporting et l'aide à la décision.

La manière dont les données sont stockées, partagées et consommées influence fortement le découpage architectural. Les décisions de données ont souvent une durée de vie supérieure à celle des applications qui les utilisent.

Une base partagée peut faciliter transactions et jointures, mais accroître le couplage. Des bases indépendantes peuvent renforcer l'autonomie, mais compliquer les transactions, les requêtes transverses et la cohérence.

### 2.3 Architecture Decision Records (ADR)

Un ADR permet de conserver le raisonnement derrière une décision architecturale.

Structure de base :
- **Context** : problème, contraintes et situation ;
- **Decision** : choix retenu ;
- **Consequences** : effets positifs et négatifs du choix.

Un ADR ne doit pas seulement annoncer une technologie. Il doit rendre explicites les raisons du choix et ses conséquences. Le livre utilise les ADR pour documenter les décisions prises dans les chapitres suivants.

### 2.4 Architecture Fitness Functions

Une Architecture Fitness Function est un mécanisme permettant d'évaluer objectivement une caractéristique architecturale ou le respect d'une règle.

Le but est de rendre certaines propriétés vérifiables et de prévenir la dégradation progressive de l'architecture.

Le chapitre distingue notamment :
- **Atomic fitness function** : vérifie une caractéristique ou une règle ciblée ;
- **Holistic fitness function** : évalue une caractéristique plus large ou une combinaison de propriétés.

Exemple complémentaire d'application : un test ArchUnit qui interdit à un Controller de dépendre directement d'un Repository. Cette règle automatise une contrainte de structure ; elle ne remplace pas les tests métier.

### 2.5 Architecture versus Design

Le chapitre propose de garder une distinction pratique entre :
- **Architecture** : décisions structurantes qui influencent le système et sont coûteuses à modifier ;
- **Design** : décisions plus locales relatives à la réalisation concrète.

La frontière n'est pas absolue. Une décision de design peut devenir architecturale lorsqu'elle a un impact transversal ou durable.

### 2.6 Vocabulaire architectural

| Terme | Sens |
|---|---|
| Service | Unité logicielle offrant une responsabilité ou capacité identifiable. |
| Coupling | Niveau de dépendance entre éléments logiciels. |
| Component | Bloc architectural ou unité logicielle ayant une responsabilité. |
| Synchronous communication | L'appelant attend la réponse du destinataire. |
| Asynchronous communication | L'émetteur n'attend pas nécessairement une réponse immédiate. |
| Orchestrated coordination | Un coordinateur pilote les étapes d'un workflow. |
| Choreographed coordination | Les participants réagissent aux événements sans coordinateur central unique. |
| Atomicity | Propriété selon laquelle les opérations d'un ensemble sont traitées comme une unité indivisible, selon les garanties du mécanisme concerné. |
| Contract | Interface ou accord définissant les interactions entre éléments logiciels. |

### 2.7 Cas fil rouge du livre : Sysops Squad

Le livre introduit le scénario de Penultimate Electronics et de son service de support à domicile, Sysops Squad.

Le système gère notamment :
- clients et profils ;
- experts, compétences et localisations ;
- contrats et facturation ;
- tickets de support et affectation ;
- notifications ;
- base de connaissances ;
- enquêtes de satisfaction ;
- reporting.

Le système existant est présenté comme un monolithe dont les difficultés opérationnelles et évolutives motivent l'étude de sa décomposition dans la suite du livre.

Le cas sert de terrain d'application aux techniques abordées dans les chapitres suivants.

## 3. Comparaisons à retenir

| Sujet | Option A | Option B | Tension principale |
|---|---|---|---|
| Communication | Synchrone | Asynchrone | Simplicité/réponse immédiate vs découplage temporel/résilience potentielle |
| Données | Base partagée | Bases indépendantes | Transactions et requêtes simples vs autonomie et complexité distribuée |
| Coordination | Orchestration | Chorégraphie | Visibilité/contrôle central vs autonomie/découplage |
| Gouvernance | Revue manuelle | Fitness Functions | Jugement humain vs vérification répétable et automatisable |
| Structure | Monolithe | Services distribués | Simplicité opérationnelle vs autonomie et déploiement indépendant |

Aucune colonne n'est universellement supérieure. La décision dépend des exigences et des contraintes.

## 4. Application au projet fil rouge : MatchFlair

> **Analyse** (pas le livre). Fil rouge retenu le 2026-12-06 : le projet réel MatchFlair, à la place de
> l'e-commerce du pack. Sources : `docs/architecture/`.

Les notions du chapitre ont déjà un équivalent concret :

| Notion du chapitre | Dans MatchFlair | Où |
|---|---|---|
| Pas de best practice universelle | Deux services, une base partagée, une seule machine : défendables pour un développeur seul, discutables à plus grande échelle | ADR-008, ADR-009, ADR-025 |
| Données opérationnelles | Fixtures (`ds`), pronostics, points (`public`) | ADR-009 |
| Données analytiques | Classements et statistiques calculés à partir des pronostics | `api/src/modules/` |
| ADR | Cinq décisions reconstituées, dont quatre en `Proposé` faute de motivation écrite | `docs/architecture/adr/` |
| Fitness function atomique | « Aucun appel Prisma hors repository » ; « l'API n'écrit jamais dans `ds` » | ADR-009, registre de dette |
| Fitness function holistique | « Aucun match terminé depuis plus d'une heure avec des pronostics non notés » | ADR-010 |
| Chorégraphie | Le data-service publie `MATCH_FINISHED`, l'API réagit | ADR-010 |
| Communication asynchrone et ses coûts | Redis pub/sub livre au plus une fois : rattrapage au démarrage de l'API | ADR-010 |
| Architecture vs design | Base partagée (architecture) vs DDD allégé par module (design) | ADR-009, `/back-impl` |

**Exercice ouvert :** les ADR-001, 008, 009 et 010 attendent leurs motivations. Les retrouver et les défendre avec la
grille du chapitre (contexte, options, compromis, conditions de réévaluation) est la meilleure mise en pratique.

## 5. Exemple de raisonnement : REST ou Kafka entre Order et Payment

REST synchrone peut convenir si le parcours exige une réponse immédiate et si la dépendance de disponibilité est acceptable.

Une communication asynchrone via Kafka peut convenir si la commande doit être enregistrée sans attendre le traitement du paiement et si le système sait gérer les états intermédiaires.

L'asynchrone introduit cependant des responsabilités : idempotence, doublons, retries, ordre des événements, messages en échec, observabilité et cohérence différée.

La bonne décision dépend du contrat métier : que signifie « commande créée » ? Quand le client doit-il être informé ? Quels états intermédiaires sont acceptables ?

## 6. Gouvernance et dette architecturale

À distinguer :
- **ADR** : pourquoi une décision a été prise et quelles conséquences elle entraîne ;
- **registre de dette architecturale** : quels compromis ou problèmes structurels doivent être suivis ;
- **audit architectural** : démarche d'examen de l'architecture réelle et de ses risques ;
- **Fitness Function** : mécanisme de vérification d'une propriété ou règle.

Un ADR peut documenter un compromis ; le registre de dette peut suivre un effet négatif concret ou un risque établi. Une hypothèse non vérifiée ne doit pas être enregistrée comme une dette avérée.

## 7. Questions réutilisables en situation professionnelle

1. Quel problème cherchons-nous réellement à résoudre ?
2. Quelles sont les contraintes métier, techniques et organisationnelles ?
3. Quelles alternatives sont raisonnables ?
4. Quels compromis acceptons-nous ?
5. Quelles conséquences apparaîtront dans six mois ou deux ans ?
6. Comment saurons-nous que la décision reste adaptée ?
7. Quelles règles architecturales méritent d'être automatisées ?
8. Quelles décisions doivent être consignées dans un ADR ?

## 8. Exercices et évaluation

### Cas de décision en attente

Contexte :
- équipe de 5 développeurs ;
- environ 300 commandes par jour ;
- évolution progressive du produit ;
- budget d'infrastructure limité ;
- la direction souhaite immédiatement 12 microservices, Kafka et Kubernetes.

Le choix « monolithe modulaire » a été sélectionné dans l'interface, mais la justification reste à fournir.

**À faire :** expliquer les contraintes, les alternatives, les trade-offs, les risques et les conditions qui pourraient justifier une évolution vers des services distribués.

Ne pas considérer ce choix comme une décision validée tant que le raisonnement n'a pas été examiné et accepté.

### Autres exercices proposés

- choisir entre REST et Kafka pour le workflow Order/Payment et justifier les états métier ;
- définir une règle ArchUnit pour empêcher un Controller d'accéder directement à un Repository ;
- comparer une base PostgreSQL partagée à des bases indépendantes et rédiger un ADR.

## 9. Points à revoir

- justification complète du choix « monolithe modulaire » dans le cas des 5 développeurs ;
- mini-évaluation et maîtrise réelle des distinctions ;
- critères concrets de réévaluation de l'architecture initiale.

## 10. Synthèse

Le message essentiel du chapitre est de remplacer la recherche de recettes universelles par un raisonnement contextualisé et explicite.

Un architecte doit :
- comprendre le problème avant de choisir ;
- comparer plusieurs options ;
- assumer et documenter les compromis ;
- vérifier dans le temps que l'architecture conserve ses qualités ;
- distinguer décisions, conséquences, risques et dettes.

## 11. Historique des mises à jour

| Date | Modification | Motif |
|---|---|---|
| 2026-12-06 | Création de la synthèse initiale | Consolidation des thèmes étudiés du chapitre 1 |
| 2026-12-06 | Section 4 : fil rouge MatchFlair à la place de l'e-commerce | Choix de l'utilisateur : appliquer le livre au projet réel |
| À compléter |  | Enrichissement après exercices, corrections et validation |
