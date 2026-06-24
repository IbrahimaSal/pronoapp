# /mobile-ui — Implémentation UI mobile PronoApp

Composants atomic + écrans React Native. Invoqué par `/implement` (Phase 5, complément de `/mobile-impl`) quand l'UI atomic fine est touchée.

**Spec source de vérité** : `docs/v2/atomic-design-specifications.md`
**Maquettes HTML** : `docs/v2/screens/screens-*.html`

## Quand invoquer

- Création/déplacement d'un atom, molecule, organism.
- Refonte visuelle d'un screen existant.
- Nouvel écran avec layout significatif.
- Migration vers les tokens du design system.

**Non invoqué pour** : wiring API sans changement UI, fix logique sans impact visuel, navigation pure.

## Classification atomic

| Niveau | Définition | Test rapide |
|---|---|---|
| **Atom** | Primitif pur, aucune composition d'autres composants projet | Pas de dépendance interne |
| **Molecule** | 2-4 atoms, **dropable dans n'importe quel screen sans adapter** | Test : « je peux la dropper dans 3 screens sans la modifier ? » → oui |
| **Organism** | Compose des molecules, état local significatif ou rôle contextuel | Test : « est-ce qu'il *fait* quelque chose (scroll, état, animation) ? » → oui |
| **Screen** | Page complète. Connecte data + navigation. Zéro style direct. |

**Doute molecule vs organism** → commencer molecule. Si `useState` complexe / `useEffect` métier / `FlatList` multi-sections apparaît → promouvoir.

**Règle absolue** : un screen ne crée jamais un atom inline.

## Tokens — obligatoires

**Jamais de couleur, font-size, spacing, radius hardcodés**. Toujours via `@/theme/`.

```typescript
import { colors } from '@/theme/colors';
import { typography } from '@/theme/typography';
import { spacing, radius } from '@/theme/spacing';

// ✅
backgroundColor: colors.s2,
padding: spacing.md,
borderRadius: radius.md,
fontSize: typography.body.fontSize,

// ❌
backgroundColor: '#161e2e',
padding: 12,
```

### Correspondance CSS maquettes → tokens

| CSS | Token | Valeur |
|---|---|---|
| `--bg` | `colors.bg` | `#080c12` |
| `--s1` / `s2` / `s3` | `colors.s1/s2/s3` | `#0f1520` / `#161e2e` / `#1e293b` |
| `--b` / `--bl` | `colors.border` / `colors.borderL` | `#1e293b` / `#2d3f57` |
| `--t` / `--t2` / `--t3` | `colors.t1/t2/t3` | `#f1f5f9` / `#94a3b8` / `#4b5e78` |
| `--cyan` / `--blue` / `--green` / `--orange` / `--red` / `--purple` | `colors.<nom>` | — |
| `--cd` / `--rd` / `--gd` / `--od` / `--pd` / `--bd` | `colors.<nom>Dim` | rgba(…, 0.12) |
| `--fu` | `'Outfit'` | UI général |
| `--fc` | `'DM Mono'` | Scores, chiffres |

## Règles code

- **`StyleSheet.create({})`** toujours — pas d'objet inline (sauf composition conditionnelle `style={[base, isActive && active]}`).
- **Styles nommés par ce qu'ils SONT**, pas par où ils sont utilisés (`card`, pas `leagueDetailCard`).
- **Interface `<Composant>Props`**, props optionnelles défaut dans la déstructuration, pas de `any`.
- **Un composant par fichier**, export nommé (pas default).
- **Barrel `index.ts`** dans chaque dossier (`atoms/`, `molecules/`, `organisms/`).
- **Imports via barrel** : `import { Button } from '@/components/atoms'` — pas le chemin direct.

## Pièges RN

- **Fonts Outfit/DM Mono** déclarées dans `react-native.config.js` et linkées.
- **SafeAreaView** depuis `react-native-safe-area-context`, jamais `react-native`. `ScreenShell` gère — ne pas re-wrapper.
- **KeyboardAvoidingView** : `behavior='padding'` iOS, `'height'` Android. `ScreenShell` avec `scrollable=true` gère.
- **`FlatList` jamais dans `ScrollView`** (conflit scroll natif).
- **Images externes** : `defaultSource` ou état loading (logos provider souvent `null`).
- **`StyleSheet.create` hors composant** (sinon recréation à chaque render).
- **Animations** : `Animated.loop` + `useNativeDriver: true` obligatoire.

## Structure dossiers

```
mobile/src/
├── theme/             tokens uniquement (colors, typography, spacing, index)
└── components/
    ├── atoms/         + index.ts barrel
    ├── molecules/     + index.ts barrel
    └── organisms/     + index.ts barrel
```

## Validation visuelle

Voir protocole obligatoire dans `/mobile-impl` (vérification sur device, comparaison maquette HTML, 4 états : default/active/disabled/loading, état vide, grep `#[0-9a-fA-F]` pour vérifier zéro couleur hardcodée).
