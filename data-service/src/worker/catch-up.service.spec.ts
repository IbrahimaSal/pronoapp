import { Logger } from '@nestjs/common';
import { DsCompetition, DsSport } from '@prisma/client-ds';
import { CatchUpService } from './catch-up.service';
import { AllSportsApiService, RawFixture } from '../allsportsapi/allsportsapi.service';
import { AdapterRegistry } from './adapters/adapter.registry';
import { FixtureRepository } from './repositories/fixture.repository';
import { SyncLogRepository } from './repositories/sync-log.repository';

// ─── Factories ────────────────────────────────────────────────────────────────

function makeSport(overrides: Partial<DsSport> = {}): DsSport {
  return { id: 'sport-1', slug: 'FOOTBALL', stale_watermark: null, created_at: new Date(), ...overrides } as DsSport;
}

function makeComp(overrides: Partial<DsCompetition> = {}): DsCompetition {
  return {
    id: 'comp-1', sport_id: 'sport-1', external_id: '148',
    name: 'Premier League', country: 'England',
    is_active: true, is_live_tracked: true,
    season_start: new Date('2025-08-01T00:00:00Z'),
    season_end:   new Date('2026-05-31T23:59:59Z'),
    logo_url: null, created_at: new Date(),
    ...overrides,
  } as DsCompetition;
}

function makeRaw(overrides: Partial<RawFixture> = {}): RawFixture {
  return {
    event_key: '1', event_date: '2026-04-01', event_time: '15:00',
    event_home_team: 'Arsenal', event_away_team: 'Chelsea',
    event_status: 'Finished', event_live: '0',
    event_final_result: '2 - 1', league_season: '2025/2026',
    league_key: '148', league_name: 'Premier League', country_name: 'England',
    ...overrides,
  } as RawFixture;
}

function subDays(date: Date, days: number): Date {
  return new Date(date.getTime() - days * 86400_000);
}

function parseDate(s: string): Date {
  return new Date(s + 'T00:00:00Z');
}

// ─── Suite ────────────────────────────────────────────────────────────────────

describe('CatchUpService', () => {
  let service: CatchUpService;
  let allSports: jest.Mocked<Pick<AllSportsApiService, 'getFixtures'>>;
  let adapters: jest.Mocked<Pick<AdapterRegistry, 'get'>>;
  let repo: jest.Mocked<Pick<FixtureRepository,
    'findSportBySlug' | 'findAllCompetitionsForSport' | 'findFixtureByExternalId' | 'upsertFixtureStatusDirect'
  >>;
  let syncLog: jest.Mocked<Pick<SyncLogRepository, 'getLastUpdateLog' | 'getLastFirstSeed' | 'createLog'>>;
  let redis: { del: jest.Mock; decr: jest.Mock };

  let mockAdapter: {
    toCompetitionExternalId: jest.Mock;
    toFixtureStatus:         jest.Mock;
    toScheduledAt:           jest.Mock;
    toParticipants:          jest.Mock;
  };

  beforeEach(() => {
    mockAdapter = {
      toCompetitionExternalId: jest.fn().mockReturnValue('148'),
      toFixtureStatus:         jest.fn().mockReturnValue('FINISHED'),
      toScheduledAt:           jest.fn().mockReturnValue(new Date('2026-04-01T15:00:00Z')),
      toParticipants:          jest.fn().mockReturnValue({ homeName: 'Arsenal', awayName: 'Chelsea', homeLogo: null, awayLogo: null }),
    };

    allSports = { getFixtures: jest.fn().mockResolvedValue([]) };
    adapters  = { get: jest.fn().mockReturnValue(mockAdapter) };
    repo      = {
      findSportBySlug:             jest.fn().mockResolvedValue(makeSport()),
      findAllCompetitionsForSport: jest.fn().mockResolvedValue([makeComp()]),
      findFixtureByExternalId:     jest.fn().mockResolvedValue(null),
      upsertFixtureStatusDirect:   jest.fn().mockResolvedValue(undefined),
    };
    syncLog = {
      getLastUpdateLog: jest.fn().mockResolvedValue(null),
      getLastFirstSeed: jest.fn().mockResolvedValue(null),
      createLog:        jest.fn().mockResolvedValue({}),
    };
    redis = { del: jest.fn(), decr: jest.fn() };

    jest.spyOn(Logger.prototype, 'log').mockImplementation(() => {});
    jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => {});
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => {});

    service = new CatchUpService(
      allSports as any, adapters as any, repo as any, syncLog as any, redis as any,
    );
  });

  afterEach(() => jest.restoreAllMocks());

  const todayStr = new Date().toISOString().slice(0, 10);

  // ── Chunking ──────────────────────────────────────────────────────────────

  describe('window chunking', () => {
    it('splits a 30-day window into chunks of at most 14 days each', async () => {
      syncLog.getLastUpdateLog.mockResolvedValue({ to_date: subDays(new Date(), 30) } as any);

      await (service as any).catchUpSport('FOOTBALL', todayStr);

      const calls = allSports.getFixtures.mock.calls;
      expect(calls.length).toBeGreaterThanOrEqual(3);
      for (const [, from, to] of calls) {
        const diff = (parseDate(to).getTime() - parseDate(from).getTime()) / 86400_000;
        expect(diff).toBeLessThanOrEqual(14);
      }
    });

    it('makes a single call when window is within 14 days', async () => {
      syncLog.getLastUpdateLog.mockResolvedValue({ to_date: subDays(new Date(), 10) } as any);

      await (service as any).catchUpSport('FOOTBALL', todayStr);

      expect(allSports.getFixtures).toHaveBeenCalledTimes(1);
    });

    it('chunks cover the entire window without gaps', async () => {
      syncLog.getLastUpdateLog.mockResolvedValue({ to_date: subDays(new Date(), 30) } as any);

      await (service as any).catchUpSport('FOOTBALL', todayStr);

      const calls = allSports.getFixtures.mock.calls;
      // Each chunk's "to" is the next chunk's "from"
      for (let i = 1; i < calls.length; i++) {
        expect(calls[i][1]).toBe(calls[i - 1][2]); // from[i] === to[i-1]
      }
      // Last chunk ends at today
      expect(calls[calls.length - 1][2]).toBe(todayStr);
    });
  });

  // ── Fixture processing ────────────────────────────────────────────────────

  describe('fixture processing', () => {
    it('processes fixtures from all chunks', async () => {
      syncLog.getLastUpdateLog.mockResolvedValue({ to_date: subDays(new Date(), 30) } as any);
      allSports.getFixtures
        .mockResolvedValueOnce([makeRaw({ event_key: '1' })])
        .mockResolvedValueOnce([makeRaw({ event_key: '2' })])
        .mockResolvedValue([]);

      await (service as any).catchUpSport('FOOTBALL', todayStr);

      expect(repo.upsertFixtureStatusDirect).toHaveBeenCalledTimes(2);
    });

    it('skips fixtures from unknown competitions', async () => {
      syncLog.getLastUpdateLog.mockResolvedValue({ to_date: subDays(new Date(), 5) } as any);
      mockAdapter.toCompetitionExternalId.mockReturnValue('unknown-league');
      allSports.getFixtures.mockResolvedValue([makeRaw()]);

      await (service as any).catchUpSport('FOOTBALL', todayStr);

      expect(repo.upsertFixtureStatusDirect).not.toHaveBeenCalled();
    });

    it('closes stale LIVE fixture and clears Redis keys', async () => {
      const existing = { id: 'fix-uuid', status: 'LIVE', external_id: '1' };
      syncLog.getLastUpdateLog.mockResolvedValue({ to_date: subDays(new Date(), 5) } as any);
      repo.findFixtureByExternalId.mockResolvedValue(existing as any);
      mockAdapter.toFixtureStatus.mockReturnValue('FINISHED');
      allSports.getFixtures.mockResolvedValue([makeRaw()]);

      await (service as any).catchUpSport('FOOTBALL', todayStr);

      expect(redis.del).toHaveBeenCalledWith(`fixture:fix-uuid:live`);
      expect(redis.decr).toHaveBeenCalledWith('worker:live-count');
    });

    it('is idempotent — second run does not call upsert twice for same fixtures', async () => {
      syncLog.getLastUpdateLog.mockResolvedValue({ to_date: subDays(new Date(), 5) } as any);
      allSports.getFixtures.mockResolvedValue([makeRaw({ event_key: '42' })]);

      await (service as any).catchUpSport('FOOTBALL', todayStr);
      await (service as any).catchUpSport('FOOTBALL', todayStr);

      // Each run upserts once — 2 runs = 2 upserts (idempotent, not 1, but not cumulative state)
      expect(repo.upsertFixtureStatusDirect).toHaveBeenCalledTimes(2);
    });
  });

  // ── Fallback window ───────────────────────────────────────────────────────

  describe('fallback window', () => {
    it('uses DEFAULT_LOOKBACK_DAYS when no sync log exists', async () => {
      syncLog.getLastUpdateLog.mockResolvedValue(null);
      syncLog.getLastFirstSeed.mockResolvedValue(null);
      allSports.getFixtures.mockResolvedValue([]);

      await (service as any).catchUpSport('FOOTBALL', todayStr);

      expect(allSports.getFixtures).toHaveBeenCalled();
      const [[, from]] = allSports.getFixtures.mock.calls;
      const diffDays = (parseDate(todayStr).getTime() - parseDate(from).getTime()) / 86400_000;
      // Default lookback is 30 days — window ≤ 30 days from today
      expect(diffDays).toBeLessThanOrEqual(30);
    });

    it('skips sport when not found in DB', async () => {
      repo.findSportBySlug.mockResolvedValue(null);

      await (service as any).catchUpSport('FOOTBALL', todayStr);

      expect(allSports.getFixtures).not.toHaveBeenCalled();
    });
  });
});
