# FREE-004 — Distribution Android : lien d'installation public et métadonnées d'application

**Priorité** : P2
**Module(s)** : `.github/workflows/deploy-mobile.yml`, `mobile/app.json`, `mobile/android/app/build.gradle`
**Statut** : 🔵 À faire
**Dépend de** : [FREE-003](./FREE-003.md)
**Story points** : 2
**Source** : plan d'action freelance (`dc/PLAN_ACTION_PROJETS.md`)

> En tant que recruteur ou lead technique, je veux pouvoir installer l'application sur mon téléphone depuis un lien, afin de voir le produit fonctionner au lieu d'en lire la description.

---

## Constat

Le plus gros est déjà fait : `deploy-mobile.yml` construit un APK signé à chaque push sur `main`
touchant `mobile/`, et le publie sur Firebase App Distribution dans le groupe `testers`. Il reste
trois détails qui empêchent de l'utiliser comme vitrine.

| Point | État | À faire |
|---|---|---|
| Nom d'application | `mobile/app.json` contient encore `"name": "Mobile"`, `"displayName": "Mobile"` | Passer à `PronoApp` |
| Version | `versionCode 1`, `versionName "1.0"` dans `build.gradle` | Incrémenter, et décider d'une règle (incrément automatique en CI ou manuel) |
| Diffusion | Groupe `testers` fermé | Activer un lien d'installation public Firebase App Distribution, à mettre dans le README et dans le dossier de compétences |

## Actions

- [ ] Corriger `app.json` et vérifier le libellé affiché sous l'icône après installation
- [ ] Incrémenter `versionCode` et `versionName`
- [ ] Relancer le workflow et vérifier qu'il passe toujours (dernier run : juillet 2026)
- [ ] Activer le lien d'installation public et le tester depuis un téléphone qui n'est pas le tien
- [ ] Reporter le lien dans le `README.md` et dans `dc/DOSSIER_FREELANCE_EXPERIENCES.md`
- [ ] Vérifier que l'APK pointe bien sur l'API en https de [FREE-003](./FREE-003.md)

## Hors périmètre : le Play Store

Écarté sciemment. Il demande un compte développeur (25 dollars une fois), un bundle AAB au lieu de
l'APK (`./gradlew bundleRelease`), une fiche produit, des captures, une politique de confidentialité
et le formulaire de sécurité des données, plus un délai de revue. Environ 6 heures et plusieurs jours
d'attente, pour aucun effet sur une prise de mission. À reconsidérer seulement si l'objectif devient
d'avoir de vrais utilisateurs.

## Critères d'acceptation

- [ ] L'application s'installe depuis le lien public sur un appareil Android tiers
- [ ] Le nom affiché est `PronoApp`, pas `Mobile`
- [ ] L'application fonctionne de bout en bout sur cet appareil : inscription, création de ligue, pronostic, score en direct
- [ ] Le lien figure dans le README et dans le dossier de compétences
