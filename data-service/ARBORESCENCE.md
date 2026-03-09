# Arborescence — data-service/

NestJS · Port 3001 · Redis Streams · SportDevs WebSocket

## Patterns architecturaux
- **Strategy** par sport (football/basketball/tennis/rugby)
- **Anti-Corruption Layer** : modèle unifié interne, les providers ne traversent jamais le domaine
- **EDA** via Redis Streams (`match.events`)
- **Mode MANUAL** : pas de crons auto, tout via endpoints `/admin`

```
data-service/src/
│
├── domain/                            ← Cœur métier (aucune dépendance externe)
│   ├── models/
│   │   ├── incident-type.enum.ts      ← Types d'incidents par sport
│   │   ├── unified-score-event.ts     ← Score live unifié
│   │   ├── unified-incident.ts        ← Incident unifié
│   │   ├── unified-fixture.ts         ← Match à venir unifié
│   │   └── unified-result.ts          ← Résultat final unifié
│   ├── ports/
│   │   ├── live.strategy.ts           ← Interface LiveStrategy (connect/onScore/onIncident…)
│   │   ├── fixtures.strategy.ts       ← Interface FixturesStrategy
│   │   └── incident-translator.ts     ← Interface IncidentTranslator (toUnified/toText)
│   └── events/
│       ├── stream-events.ts           ← Noms des events Redis Streams
│       └── event-types.ts             ← Payloads typés par event
│
├── strategies/                        ← Implémentations par SPORT (pas par provider)
│   ├── football/
│   │   ├── sportdevs-football-live.strategy.ts
│   │   └── football.translator.ts
│   ├── basketball/
│   │   ├── sportdevs-basketball-live.strategy.ts
│   │   └── basketball.translator.ts
│   ├── tennis/
│   │   ├── sportdevs-tennis-live.strategy.ts
│   │   └── tennis.translator.ts
│   ├── rugby/
│   │   ├── sportdevs-rugby-live.strategy.ts
│   │   └── rugby.translator.ts
│   ├── strategy.registry.ts           ← getLiveStrategy(sport) → LiveStrategy
│   └── translator.registry.ts         ← getTranslator(sport) → IncidentTranslator
│
├── shared/                            ← Clients techniques réutilisables
│   ├── sportdevs/
│   │   ├── sportdevs.client.ts        ← WS autoReconnect + REST fetch
│   │   └── sportdevs.auth.ts          ← Gestion API key
│   └── request-governor.ts            ← Budget req: MANUAL/CONTROLLED/AUTO
│
├── core/
│   ├── redis/
│   │   ├── redis.module.ts
│   │   ├── redis.provider.ts          ← ioredis instance (REDIS_CLIENT token)
│   │   └── stream.service.ts          ← XADD/XREADGROUP/XACK abstraits
│   └── config/
│       └── data-service.config.ts     ← SPORT_PROVIDER_CONFIG (4 sports)
│
├── sync/
│   ├── live-sync.service.ts           ← Orchestre connect/onScore/onIncident → Redis Streams
│   └── competition-registry.ts        ← Config compétitions (externalId, sport, cronFreq)
│
├── handlers/
│   ├── live-cache.handler.ts          ← score.updated → Redis hash live:score:{id}
│   ├── timeline.handler.ts            ← incident.occurred → Redis list live:timeline:{id}
│   └── ws-relay.handler.ts            ← score/incident → Socket.IO push mobile
│
├── websocket/
│   └── ws.gateway.ts                  ← Socket.IO namespace /live, rooms match:{id}/sport:{id}
│
├── admin/
│   └── admin.controller.ts            ← POST /admin/live/start|stop/:sport
│                                         GET  /admin/live/status
│                                         GET  /admin/live/matches
│                                         GET  /admin/live/score/:eventId
│                                         GET  /admin/budget
│
└── app/
    └── app.module.ts                  ← Module racine, assemble tout
```

## Redis Streams — Events publiés

| Event | Payload | Handler consommateur |
|---|---|---|
| `match.kicked_off` | eventId, sport, homeTeam, awayTeam | — |
| `score.updated` | eventId, sport, homeScore, awayScore, minute, period | live-cache, ws-relay |
| `incident.occurred` | eventId, sport, type, minute, player, team | timeline, ws-relay |
| `match.finished` | eventId, sport, homeScore, awayScore, winner | api (scoring) |
| `fixtures.synced` | competitionId, sport, newCount, updatedCount | — |

## Redis — Clés utilisées

| Clé | Type | Contenu | TTL |
|---|---|---|---|
| `live:score:{eventId}` | Hash | homeScore, awayScore, minute, period | 2h |
| `live:timeline:{eventId}` | List | incidents JSON (texte incl.) | 24h |
| `live:matches` | Set | IDs matchs en cours | — |

## Sports supportés

| Sport | Provider | Mode | WS URL |
|---|---|---|---|
| Football | SportDevs | WebSocket | `wss://soccer.sportdevs.com` |
| Basketball | SportDevs | WebSocket | `wss://basketball.sportdevs.com` |
| Tennis | SportDevs | WebSocket | `wss://tennis.sportdevs.com` |
| Rugby | SportDevs | WebSocket | `wss://rugby.sportdevs.com` |

## Variables d'environnement

```env
SPORTDEVS_API_KEY=xxx
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=
PORT=3001
NODE_ENV=development
```

## Commandes

```bash
pnpm nx serve data-service     # dev
pnpm nx build data-service     # build

# Admin API (mode MANUAL)
curl -X POST http://localhost:3001/admin/live/start/football
curl -X POST http://localhost:3001/admin/live/stop/football
curl http://localhost:3001/admin/live/status
curl http://localhost:3001/admin/budget
curl http://localhost:3001/admin/live/score/{eventId}
```
