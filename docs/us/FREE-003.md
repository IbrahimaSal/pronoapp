# FREE-003 — API en HTTPS sur un nom de domaine

**Priorité** : P1 — débloque iOS, assainit Android, rend l'API présentable
**Module(s)** : `infra/`, instance EC2, `mobile/src/config/api.config.ts`, `mobile/android/app/src/main/AndroidManifest.xml`
**Statut** : 🔵 À faire
**Dépend de** : —
**Story points** : 5
**Source** : plan d'action freelance (`dc/PLAN_ACTION_PROJETS.md`)

> En tant qu'utilisateur de l'application, je veux que les échanges avec l'API soient chiffrés, afin que mes identifiants ne circulent pas en clair. En tant que développeur, je veux une URL d'API présentable et compatible iOS.

---

## Pourquoi c'est la tâche la plus rentable du lot

L'application mobile appelle `http://15.237.90.56/api` et `http://15.237.90.56:3001`, en clair, sur une IP.

| Conséquence | Détail |
|---|---|
| **iOS impossible** | `mobile/ios/Mobile/Info.plist` a `NSAllowsArbitraryLoads` à `false`. App Transport Security bloque tout appel HTTP en clair : aucun écran ne se chargera. Activer l'exception est à écarter, le commentaire du fichier le dit lui-même et Apple la refuse en revue |
| **Android fragile** | Ça ne passe que grâce à `android:usesCleartextTraffic="true"` dans le manifeste. C'est précisément ce qu'un reviewer regarde, et c'est une mauvaise ligne à montrer dans un dépôt public |
| **Rien à montrer** | Sans domaine, pas de Swagger publiable comme preuve vivante dans le README ou en entretien |
| **Mots de passe en clair** | L'authentification email/mot de passe transite sans TLS |

La phase 1.3 de `ROADMAP.md` prévoyait déjà nginx et Let's Encrypt, sans aller au bout. Ce ticket la termine.

## Actions

1. Acheter un nom de domaine (environ 10 euros par an) et créer les enregistrements A vers l'IP élastique,
   pour l'API et pour le service de données.
2. Installer un reverse proxy à TLS automatique sur l'instance EC2, devant les ports 3000 et 3001.
   Caddy obtient et renouvelle le certificat Let's Encrypt sans configuration supplémentaire ;
   nginx avec certbot fonctionne aussi mais demande plus de mise en place.
3. Vérifier que les ports 80 et 443 sont ouverts dans le security group Terraform, et que 3000 et 3001
   ne sont plus exposés publiquement : seul le proxy doit les atteindre.
4. `mobile/src/config/api.config.ts` : remplacer les deux URL de production par le domaine en `https`.
   La bascule `__DEV__` et les hôtes de développement (`localhost`, `10.0.2.2`) restent inchangés.
5. `AndroidManifest.xml` : retirer `android:usesCleartextTraffic="true"`.
6. `Info.plist` : ne rien changer, `NSAllowsArbitraryLoads` reste à `false`.
7. Mettre à jour les callbacks OAuth Google et Microsoft avec les nouvelles URL en https.
8. Répercuter le domaine dans `infra/` et dans la documentation de déploiement.

## Critères d'acceptation

- [ ] `curl https://<domaine>/api/...` répond avec un certificat valide
- [ ] Le renouvellement automatique du certificat est en place (vérifier la configuration, pas attendre 90 jours)
- [ ] Les ports 3000 et 3001 ne sont plus joignables directement depuis Internet
- [ ] L'application Android en build release fonctionne sans `usesCleartextTraffic`
- [ ] Une build iOS lancée depuis Xcode charge les écrans et l'authentification fonctionne
- [ ] Connexion Google et connexion Microsoft fonctionnent avec les nouveaux callbacks
- [ ] Le Swagger est accessible en https et peut être cité dans le README
- [ ] Les scores en direct arrivent toujours : WebSocket en `wss://` et flux SSE testés
