import { Logger } from '@nestjs/common';
import { DsCompetition, DsSport } from '@prisma/client-ds';
import { BootstrapCalendarSyncService } from './bootstrap-calendar-sync.service';
import { AllSportsApiService } from '../allsportsapi/allsportsapi.service';
import { FixtureUpsertService } from './fixture-upsert.service';
import { FixtureRepository } from './repositories/fixture.repository';
import { SyncLogRepository } from './repositories/sync-log.repository';

function makeSport(overrides: Partial<DsSport> = {}): DsSport {
  return { id: 'sport-1', slug: 'FOOTBALL', stale_watermark: null, created_at: new Date(), ...overrides } as DsSport;
}

function makeComp(overrides: Partial<DsCompetition> = {}): DsCompetition {
  return {
    id: 'comp-1',
    sport_id: 'sport-1',
    external_id: '42',
    name: 'Premier League',
    country: 'England',
    is_active: true,
    is_live_tracked: false,
    season_start: new Date('2025-08-01T00:00:00Z'),
    season_end: new Date('2026-05-31T23:59:59Z'),
    logo_url: null,
    created_at: new Date(),
    ...overrides,
  } as DsCompetition;
}

describe('BootstrapCalendarSyncService', () => {
  let service: BootstrapCalendarSyncService;
  let allSports: jest.Mocked<Pick<AllSportsApiService, 'getFixturesByLeague'>>;
  let upsert: jest.Mocked<Pick<FixtureUpsertService, 'upsertFixture'>>;
  let repo: jest.Mocked<Pick<FixtureRepository, 'findSportBySlug' | 'findActiveCompetitionsForSport'>>;
  let syncLog: jest.Mocked<Pick<SyncLogRepository, 'createLog'>>;

  beforeEach(() => {
    allSports = { getFixturesByLeague: jest.fn().mockResolvedValue([]) };
    upsert    = { upsertFixture: jest.fn().mockResolvedValue('created') };
    repo      = {
      findSportBySlug:                jest.fn().mockResolvedValue(makeSport()),
      findActiveCompetitionsForSport: jest.fn().mockResolvedValue([makeComp()]),
    };
    syncLog = { createLog: jest.fn().mockResolvedValue({}) };

    jest.spyOn(Logger.prototype, 'log').mockImplementation(() => {});
    jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => {});
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => {});

    service = new BootstrapCalendarSyncService(
      allSports as any,
      upsert as any,
      repo as any,
      syncLog as any,
    );
    jest.spyOn(service as any, 'delay').mockResolvedValue(undefined);
  });

  afterEach(() => jest.restoreAllMocks());

  it('skips and warns when competition has no season_start', async () => {
    repo.findActiveCompetitionsForSport.mockResolvedValue([makeComp({ season_start: null })]);

    await expect(service.run()).resolves.not.toThrow();

    expect(allSports.getFixturesByLeague).not.toHaveBeenCalled();
    expect(syncLog.createLog).not.toHaveBeenCalled();
  });

  it('skips and warns when competition has no season_end', async () => {
    repo.findActiveCompetitionsForSport.mockResolvedValue([makeComp({ season_end: null })]);

    await expect(service.run()).resolves.not.toThrow();

    expect(allSports.getFixturesByLeague).not.toHaveBeenCalled();
    expect(syncLog.createLog).not.toHaveBeenCalled();
  });

  it('does not crash when sport is not yet in DB', async () => {
    repo.findSportBySlug.mockResolvedValue(null);

    await expect(service.run()).resolves.not.toThrow();

    expect(allSports.getFixturesByLeague).not.toHaveBeenCalled();
  });

  it('continues remaining competitions when one AllSports call fails', async () => {
    repo.findActiveCompetitionsForSport.mockResolvedValue([
      makeComp({ id: 'comp-1', external_id: '1', name: 'Premier League' }),
      makeComp({ id: 'comp-2', external_id: '2', name: 'Ligue 1' }),
    ]);
    allSports.getFixturesByLeague
      .mockRejectedValueOnce(new Error('API timeout'))
      .mockResolvedValue([]);

    await expect(service.run()).resolves.not.toThrow();

    // Both competitions get a sync log — even the failed one
    expect(syncLog.createLog).toHaveBeenCalledWith(
      expect.objectContaining({ competition_id: 'comp-1', details: expect.objectContaining({ errors: 1 }) }),
    );
    expect(syncLog.createLog).toHaveBeenCalledWith(
      expect.objectContaining({ competition_id: 'comp-2', details: expect.objectContaining({ errors: 0 }) }),
    );
  });

  it('records per-competition log with created/updated/skipped/errors breakdown', async () => {
    allSports.getFixturesByLeague.mockResolvedValue([
      { event_key: 'a' },
      { event_key: 'b' },
      { event_key: 'c' },
    ] as any);
    upsert.upsertFixture
      .mockResolvedValueOnce('created')
      .mockResolvedValueOnce('updated')
      .mockResolvedValueOnce('skipped');

    await service.run();

    expect(syncLog.createLog).toHaveBeenCalledWith(
      expect.objectContaining({
        competition_id: 'comp-1',
        details: { created: 1, updated: 1, skipped: 1, errors: 0 },
      }),
    );
  });

  it('counts fixture-level errors without crashing the competition sync', async () => {
    allSports.getFixturesByLeague.mockResolvedValue([
      { event_key: 'a' },
      { event_key: 'b' },
    ] as any);
    upsert.upsertFixture
      .mockResolvedValueOnce('created')
      .mockRejectedValueOnce(new Error('adapter crash'));

    await expect(service.run()).resolves.not.toThrow();

    expect(syncLog.createLog).toHaveBeenCalledWith(
      expect.objectContaining({
        details: expect.objectContaining({ created: 1, errors: 1 }),
      }),
    );
  });

  it('is idempotent — second run logs skipped with no new creates', async () => {
    allSports.getFixturesByLeague.mockResolvedValue([{ event_key: 'fx-1' }] as any);
    upsert.upsertFixture
      .mockResolvedValueOnce('created')
      .mockResolvedValueOnce('skipped');

    await service.run();
    await service.run();

    const secondLog = syncLog.createLog.mock.calls[1][0];
    expect(secondLog.details).toMatchObject({ created: 0, skipped: 1 });
  });

  it('calls getFixturesByLeague with season_start and season_end as YYYY-MM-DD strings', async () => {
    repo.findActiveCompetitionsForSport.mockResolvedValue([
      makeComp({
        external_id: '99',
        season_start: new Date('2025-08-10T00:00:00Z'),
        season_end:   new Date('2026-05-17T23:59:59Z'),
      }),
    ]);

    await service.run();

    expect(allSports.getFixturesByLeague).toHaveBeenCalledWith(
      'FOOTBALL',
      '99',
      '2025-08-10',
      '2026-05-17',
    );
  });
});
