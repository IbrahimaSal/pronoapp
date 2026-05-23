import { Logger } from '@nestjs/common';
import { BackfillService } from './backfill.service';

const WATERMARK = new Date('2026-05-23T12:00:00Z');
const BEFORE_WATERMARK = '2026-05-22';
const AFTER_WATERMARK  = '2026-05-25';

function makeRaw(eventDate: string) {
  return {
    event_key:          'RG-001',
    event_date:         eventDate,
    event_time:         '10:00',
    event_home_team:    'Player A',
    event_away_team:    'Player B',
    event_status:       '',
    event_live:         '0',
    event_final_result: null,
    league_key:         '2155',
    league_name:        'Roland Garros',
    country_name:       'France',
  };
}

describe('BackfillService.backfillSingle — watermark', () => {
  let service: BackfillService;
  let mockPrisma: any;
  let mockAllSports: any;
  let mockUpsert: any;
  let mockRepo: any;
  let mockAdapters: any;

  beforeEach(() => {
    jest.spyOn(Logger.prototype, 'log').mockImplementation(() => {});
    jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => {});

    mockPrisma = {
      dsCompetition: {
        findFirst: jest.fn().mockResolvedValue({
          id: 'comp-uuid',
          name: 'Roland Garros',
          season_start: null,
          season_end: null,
        }),
      },
    };

    mockAllSports = { getFixturesByLeague: jest.fn() };
    mockUpsert    = { upsertFixture: jest.fn().mockResolvedValue(undefined) };
    mockAdapters  = {
      get: jest.fn().mockReturnValue({
        toScheduledAt: (raw: any) => new Date(`${raw.event_date}T${raw.event_time}:00Z`),
      }),
    };
    mockRepo = {
      findSportBySlug:     jest.fn(),
      updateSportWatermark: jest.fn().mockResolvedValue(undefined),
    };

    service = new BackfillService(
      mockPrisma,
      mockAllSports,
      mockUpsert,
      mockRepo,
      mockAdapters,
    );
  });

  afterEach(() => jest.restoreAllMocks());

  it('lowers watermark when oldest fixture is before current watermark', async () => {
    mockAllSports.getFixturesByLeague.mockResolvedValue([makeRaw(BEFORE_WATERMARK)]);
    mockRepo.findSportBySlug.mockResolvedValue({ id: 'sport-uuid', stale_watermark: WATERMARK });

    await service.backfillSingle('TENNIS', '2155');

    expect(mockRepo.updateSportWatermark).toHaveBeenCalledTimes(1);
    const [, newWatermark] = mockRepo.updateSportWatermark.mock.calls[0];
    expect(newWatermark.getTime()).toBeLessThan(new Date(`${BEFORE_WATERMARK}T00:00:00Z`).getTime());
  });

  it('does not touch watermark when all fixtures are after current watermark', async () => {
    mockAllSports.getFixturesByLeague.mockResolvedValue([makeRaw(AFTER_WATERMARK)]);
    mockRepo.findSportBySlug.mockResolvedValue({ id: 'sport-uuid', stale_watermark: WATERMARK });

    await service.backfillSingle('TENNIS', '2155');

    expect(mockRepo.updateSportWatermark).not.toHaveBeenCalled();
  });

  it('does not touch watermark when stale_watermark is null', async () => {
    mockAllSports.getFixturesByLeague.mockResolvedValue([makeRaw(BEFORE_WATERMARK)]);
    mockRepo.findSportBySlug.mockResolvedValue({ id: 'sport-uuid', stale_watermark: null });

    await service.backfillSingle('TENNIS', '2155');

    expect(mockRepo.updateSportWatermark).not.toHaveBeenCalled();
  });

  it('does not touch watermark when fixture list is empty', async () => {
    mockAllSports.getFixturesByLeague.mockResolvedValue([]);
    mockRepo.findSportBySlug.mockResolvedValue({ id: 'sport-uuid', stale_watermark: WATERMARK });

    await service.backfillSingle('TENNIS', '2155');

    expect(mockRepo.findSportBySlug).not.toHaveBeenCalled();
    expect(mockRepo.updateSportWatermark).not.toHaveBeenCalled();
  });

  it('lowers watermark to exactly oldest - 1 day', async () => {
    const oldest = new Date('2026-05-22T10:00:00Z');
    mockAllSports.getFixturesByLeague.mockResolvedValue([makeRaw(BEFORE_WATERMARK)]);
    mockRepo.findSportBySlug.mockResolvedValue({ id: 'sport-uuid', stale_watermark: WATERMARK });

    await service.backfillSingle('TENNIS', '2155');

    const [, newWatermark] = mockRepo.updateSportWatermark.mock.calls[0];
    expect(newWatermark.getTime()).toBe(oldest.getTime() - 86_400_000);
  });
});
