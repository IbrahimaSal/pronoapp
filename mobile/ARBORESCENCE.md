# Arborescence — mobile/

React Native 0.79.3 · Hermes engine · iOS + Android

```
mobile/src/
├── main.tsx
├── main-web.tsx
│
├── app/
│   └── App.tsx                        ← Navigation root + auth state
│
├── api/
│   ├── client.ts                      ← axios instance + interceptors JWT
│   └── generated/                     ← Auto-généré depuis Swagger (swagger-typescript-api)
│       ├── Api.ts
│       ├── data-contracts.ts
│       └── http-client.ts
│
├── components/
│   ├── CompetitionCard.tsx
│   ├── Divider.tsx
│   ├── GlowContainer.tsx
│   ├── GradientBorder.tsx
│   ├── GradientText.tsx
│   ├── MicrosoftAuthWebView.tsx
│   ├── TrophyIcon.tsx
│   └── predictions/
│       ├── PredictionFormFactory.tsx  ← Factory pattern: football|basketball|tennis|rugby
│       ├── FootballPredictionForm.tsx
│       ├── BasketballPredictionForm.tsx
│       ├── TennisPredictionForm.tsx
│       └── RugbyPredictionForm.tsx
│
├── config/
│   ├── api.config.ts                  ← __DEV__ switch localhost/15.237.90.56
│   ├── google.config.ts
│   └── microsoft.config.ts
│
├── data/
│   └── mockCompetitions.ts
│
├── hooks/
│   └── useCountdown.ts
│
├── screens/
│   ├── SplashScreen.tsx
│   ├── OnboardingScreen.tsx
│   ├── AuthChoiceScreen.tsx
│   ├── AuthScreen.tsx
│   ├── LoginScreen.tsx
│   ├── RegisterScreen.tsx
│   ├── HomeScreen.tsx
│   ├── DashboardScreen.tsx
│   ├── SportEventsScreen.tsx          ← Liste des events par sport
│   ├── EventDetailScreen.tsx          ← Détail event + live score
│   ├── PredictionFormScreen.tsx       ← Form prono (utilise PredictionFormFactory)
│   ├── ResultsScreen.tsx
│   ├── MyLeaguesScreen.tsx
│   ├── LeagueDetailScreen.tsx
│   ├── CreateLeagueScreen.tsx
│   ├── JoinLeagueScreen.tsx
│   ├── LeaderboardScreen.tsx
│   └── ProfileScreen.tsx
│
├── services/
│   ├── api.service.ts
│   ├── auth.service.ts
│   ├── events.service.ts
│   ├── gamification.service.ts
│   ├── googleAuth.service.ts
│   ├── leagues.service.ts
│   ├── microsoftAuthWebView.service.ts
│   ├── predictions.service.ts
│   └── sports.service.ts
│
├── theme/
│   ├── index.ts
│   ├── colors.ts
│   ├── typography.ts
│   ├── spacing.ts
│   └── borderRadius.ts
│
├── types/
│   ├── auth.types.ts
│   ├── competition.types.ts
│   ├── event.types.ts
│   ├── gamification.types.ts
│   ├── league.types.ts
│   ├── prediction.types.ts
│   └── sport.types.ts                 ← Sport, Competitor interfaces
│
└── utils/
    └── tokenStorage.ts
```

## Sports supportés

| Sport | Slug | Form component |
|---|---|---|
| Football | `football` | `FootballPredictionForm` |
| Basketball | `basketball` | `BasketballPredictionForm` |
| Tennis | `tennis` | `TennisPredictionForm` |
| Rugby | `rugby` | `RugbyPredictionForm` |

## Config API

```typescript
// config/api.config.ts
const BASE_URL = __DEV__ ? 'http://localhost:3000' : 'http://15.237.90.56:3000';
```

## Commandes

```bash
pnpm nx run-android mobile     # lancer Android
pnpm nx run-ios mobile         # lancer iOS
pnpm api:generate-client       # regénérer client depuis Swagger
cd mobile/android && ./gradlew assembleRelease   # build APK
```
