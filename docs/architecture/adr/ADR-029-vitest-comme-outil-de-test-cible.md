# ADR-029 — Vitest comme outil de test cible du dépôt

- **Statut :** Accepté (rétroactif — décision du 2026-12-04 écrite dans US-105) ; migration non faite
- **Date :** 2026-12-04
- **Décideurs :** utilisateur
- **Décisions liées :** ADR-014

## Contexte

Le web est testé avec Vitest (guide de la doc Next.js) ; l'API, le data-service et les libs utilisent Jest 30 avec
`ts-jest`. Deux outils, deux syntaxes (`jest.fn` / `vi.fn`), deux configurations.

## Décision

Vitest devient l'outil cible ; la migration du reste (US-105, P3) se fera quand elle ne gênera rien. En attendant, les
deux coexistent.

## Conséquences

- **Négatives :** coexistence durable tant qu'US-105 n'est pas faite ; la CI ne lance aucun test, quel que soit
  l'outil.

## Références

US-105, `web/vitest.config.mts`.
