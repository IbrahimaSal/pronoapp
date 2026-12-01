import { BackfillService } from './backfill.service';

describe('BackfillService.backfillSingle', () => {
  const fd = { getMatches: jest.fn().mockResolvedValue([]) };
  const repo = {
    findSportBySlug: jest.fn().mockResolvedValue({ id: 'sport-1' }),
    findCompetitionByExternalIdAndSeason: jest.fn(),
    findCompetitionByExternalId: jest.fn(),
  };
  const upsert = { upsertFixture: jest.fn() };
  const odds = { enrichCompetition: jest.fn().mockResolvedValue({ skipped: true }) };
  const service = new BackfillService(fd as any, repo as any, upsert as any, odds as any);

  beforeEach(() => jest.clearAllMocks());

  it('starts the provider window 7 days before season_start (matches can precede the declared start date)', async () => {
    repo.findCompetitionByExternalIdAndSeason.mockResolvedValue({
      external_id: 'SA',
      season_year: 2026,
      season_start: new Date('2026-08-23T00:00:00Z'),
      season_end: new Date('2027-05-30T00:00:00Z'),
    });

    await service.backfillSingle('FOOTBALL', 'SA', 2026);

    expect(fd.getMatches).toHaveBeenCalledWith('SA', '2026-08-16', '2027-06-06');
  });
});
