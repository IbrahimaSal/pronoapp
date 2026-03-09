# Arborescence — api/

NestJS 11 · Prisma 6 · Port 3000 · Préfixe `/api` · Swagger `/api-docs`

```
api/src/
├── main.ts
├── assets/.gitkeep
│
├── app/
│   ├── app.module.ts          ← Module racine (14 modules métier importés)
│   ├── app.controller.ts
│   └── app.service.ts
│
├── common/
│   ├── decorators/
│   │   ├── current-user.decorator.ts
│   │   └── public.decorator.ts
│   └── seed/
│       ├── seed.module.ts
│       ├── seed.service.ts
│       ├── seed-sports.ts     ← Football, Basketball, Tennis, Rugby (4 sports)
│       ├── seed-badges.ts
│       └── seed-scoring-rules.ts
│
├── modules/
│   ├── auth/
│   │   ├── auth.module.ts
│   │   ├── application/use-cases/   ← login, register, refresh-token
│   │   ├── domain/entities/         ← refresh-token.entity.ts
│   │   ├── guards/                  ← jwt-auth-guard, google-auth.guard
│   │   ├── infrastructure/          ← refresh-token.prisma.repository
│   │   ├── presentation/            ← auth.controller + DTOs
│   │   └── strategies/              ← google.strategy, jwt.strategy
│   │
│   ├── users/
│   │   ├── users.module.ts
│   │   ├── application/use-cases/   ← change-password, delete-user, update-user
│   │   ├── domain/contracts+entities/
│   │   ├── infrastructure/
│   │   └── presentation/
│   │
│   ├── sports/
│   │   ├── sports.module.ts
│   │   ├── application/sports.service.ts
│   │   ├── domain/                  ← sport.entity.ts
│   │   ├── infrastructure/          ← sport.prisma.repository
│   │   └── presentation/            ← sports.controller + sport-response.dto
│   │
│   ├── competitions/
│   │   ├── competitions.module.ts
│   │   ├── application/competitions.service.ts
│   │   ├── domain/                  ← competition.entity, season.entity
│   │   ├── infrastructure/
│   │   └── presentation/            ← competitions.controller + DTOs
│   │
│   ├── competitors/
│   │   ├── competitors.module.ts
│   │   ├── application/competitors.service.ts
│   │   ├── domain/                  ← competitor.entity
│   │   ├── infrastructure/
│   │   └── presentation/competitors.controller
│   │
│   ├── events/
│   │   ├── events.module.ts
│   │   ├── application/events.service.ts
│   │   ├── domain/
│   │   │   ├── entities/event.entity.ts
│   │   │   └── value-objects/       ← event-odds.vo, event-result.vo
│   │   ├── infrastructure/
│   │   └── presentation/            ← events.controller + DTOs
│   │
│   ├── predictions/
│   │   ├── predictions.module.ts
│   │   ├── application/
│   │   │   ├── predictions.service.ts
│   │   │   └── use-cases/create-prediction.use-case.ts
│   │   ├── domain/
│   │   │   ├── entities/prediction.entity.ts
│   │   │   └── validators/
│   │   │       ├── prediction-validator.interface.ts
│   │   │       ├── prediction-validator.factory.ts   ← football|basketball|tennis|rugby
│   │   │       ├── football-prediction.validator.ts
│   │   │       ├── basketball-prediction.validator.ts
│   │   │       ├── tennis-prediction.validator.ts
│   │   │       └── rugby-prediction.validator.ts
│   │   ├── infrastructure/
│   │   └── presentation/            ← predictions.controller + create-prediction.dto
│   │
│   ├── scoring/
│   │   ├── scoring.module.ts
│   │   ├── application/
│   │   │   ├── scoring.service.ts
│   │   │   └── use-cases/calculate-points-for-event.use-case.ts
│   │   └── domain/evaluators/
│   │       ├── correct-winner.evaluator.ts
│   │       ├── exact-score.evaluator.ts
│   │       ├── correct-goal-difference.evaluator.ts
│   │       ├── correct-set-count.evaluator.ts
│   │       ├── correct-sets-score.evaluator.ts
│   │       ├── odds-multiplier.evaluator.ts
│   │       ├── streak-bonus.evaluator.ts
│   │       └── evaluator.registry.ts
│   │
│   ├── leagues/
│   │   ├── leagues.module.ts
│   │   ├── application/leagues.service.ts
│   │   ├── domain/                  ← league.entity, league-member.entity
│   │   ├── infrastructure/
│   │   └── presentation/            ← leagues.controller + create-league.dto
│   │
│   ├── gamification/
│   │   ├── gamification.module.ts
│   │   ├── application/gamification.service.ts
│   │   ├── domain/entities/         ← badge.entity, ranking.entity
│   │   └── presentation/gamification.controller
│   │
│   ├── insights/
│   │   ├── insights.module.ts
│   │   ├── application/insights.service.ts
│   │   ├── domain/entities/event-insight.entity.ts
│   │   └── presentation/            ← insights.controller + create-insight.dto
│   │
│   ├── external-api/               ← À migrer vers data-service progressivement
│   │   ├── external-api.module.ts
│   │   ├── api-football.service.ts
│   │   ├── mappers/api-football.mapper.ts
│   │   └── sync/                   ← sync-fixtures, sync-teams, sync.service
│   │
│   └── providers/
│       ├── providers.module.ts
│       ├── domain/provider.repository.contract.ts
│       └── infrastructure/provider.prisma.repository.ts
│
└── prisma/
    ├── prisma.module.ts
    └── prisma.service.ts
```

## Sports supportés

| Sport | Slug | Live | Provider |
|---|---|---|---|
| Football | `football` | WebSocket | SportDevs |
| Basketball | `basketball` | WebSocket | SportDevs |
| Tennis | `tennis` | WebSocket | SportDevs |
| Rugby | `rugby` | WebSocket | SportDevs |

## Commandes

```bash
pnpm nx serve api          # dev
pnpm nx build api          # build
pnpm nx test api           # tests
pnpm prisma:migrate        # migrations DB
pnpm api:generate-client   # génère le client mobile depuis Swagger
```
