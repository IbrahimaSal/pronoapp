import { OddsEnrichmentService } from '../odds-enrichment.service';
import { OddsApiClient, OddsEventWithH2H } from '../odds-api.client';
import { FixtureRepository } from '../../worker/repositories/fixture.repository';
// eslint-disable-next-line @typescript-eslint/no-var-requires
const wcOddsEvents = require('../__fixtures__/wc-odds-events.json') as any[];

function makeFdMatch(id: number, home: string | null, away: string | null, date: string, status = 'SCHEDULED') {
  return {
    id,
    utcDate: date,
    status,
    matchday: 1,
    stage: 'GROUP_STAGE',
    group: null,
    lastUpdated: date,
    homeTeam: { id: 1, name: home, shortName: home, tla: null, crest: null },
    awayTeam: { id: 2, name: away, shortName: away, tla: null, crest: null },
    score: { winner: null, duration: 'REGULAR', fullTime: { home: null, away: null }, halfTime: { home: null, away: null } },
    competition: { id: 2000, name: 'FIFA World Cup', code: 'WC', emblem: '' },
    season: { id: 1, startDate: '2026-06-11', endDate: '2026-07-19', currentMatchday: null, winner: null },
    minute: null,
    injuryTime: null,
  } as any;
}

describe('OddsEnrichmentService', () => {
  let service: OddsEnrichmentService;
  let mockOddsClient: jest.Mocked<Pick<OddsApiClient, 'getEvents'>>;
  let mockRepo: jest.Mocked<Pick<FixtureRepository, 'updateFixtureOdds'>>;

  const wcEvents: OddsEventWithH2H[] = (wcOddsEvents as any[]).map((e) => ({
    id:             e.id,
    home_team:      e.home_team,
    away_team:      e.away_team,
    commence_time:  e.commence_time,
    h2h: {
      home: e.bookmakers[0].markets[0].outcomes.find((o: any) => o.name === e.home_team)?.price ?? 2.0,
      draw: e.bookmakers[0].markets[0].outcomes.find((o: any) => o.name === 'Draw')?.price ?? null,
      away: e.bookmakers[0].markets[0].outcomes.find((o: any) => o.name === e.away_team)?.price ?? 3.0,
    },
  }));

  beforeEach(() => {
    mockOddsClient = { getEvents: jest.fn().mockResolvedValue(wcEvents) };
    mockRepo = { updateFixtureOdds: jest.fn().mockResolvedValue(undefined) };
    service = new OddsEnrichmentService(
      mockOddsClient as any,
      mockRepo as any,
    );
  });

  it('skips competition with no sport key mapping', async () => {
    const result = await service.enrichCompetition('UNKNOWN', [], 'sport-id');
    expect(result.skipped).toBe(true);
    expect(mockOddsClient.getEvents).not.toHaveBeenCalled();
  });

  it('matches France vs Morocco and calls updateFixtureOdds', async () => {
    const matches = [makeFdMatch(1, 'France', 'Morocco', '2026-06-28T19:00:00Z')];
    const result = await service.enrichCompetition('WC', matches, 'sport-id');

    expect(result.matched).toBe(1);
    expect(result.unmatched).toBe(0);
    expect(mockRepo.updateFixtureOdds).toHaveBeenCalledWith(
      'sport-id',
      '1',
      expect.objectContaining({ home: expect.any(Number), away: expect.any(Number) }),
    );
  });

  it('matches USA via override (United States → usa)', async () => {
    const matches = [makeFdMatch(3, 'United States', 'Mexico', '2026-07-05T20:00:00Z')];
    const result = await service.enrichCompetition('WC', matches, 'sport-id');
    expect(result.matched).toBe(1);
  });

  it('counts unmatched for team not in odds events', async () => {
    const matches = [makeFdMatch(99, 'Senegal', 'Ecuador', '2026-06-30T17:00:00Z')];
    const result = await service.enrichCompetition('WC', matches, 'sport-id');
    expect(result.unmatched).toBe(1);
    expect(mockRepo.updateFixtureOdds).not.toHaveBeenCalled();
  });

  it('skips TBD matches (null home/away names)', async () => {
    const matches = [makeFdMatch(50, null, null, '2026-07-10T20:00:00Z')];
    const result = await service.enrichCompetition('WC', matches, 'sport-id');
    expect(result.matched).toBe(0);
    expect(result.unmatched).toBe(0);
  });

  it('skips FINISHED fixtures', async () => {
    const matches = [makeFdMatch(1, 'France', 'Morocco', '2026-06-28T19:00:00Z', 'FINISHED')];
    const result = await service.enrichCompetition('WC', matches, 'sport-id');
    expect(result.matched).toBe(0);
    expect(mockRepo.updateFixtureOdds).not.toHaveBeenCalled();
  });

  it('continues processing remaining fixtures when one DB write fails', async () => {
    mockRepo.updateFixtureOdds
      .mockRejectedValueOnce(new Error('DB error'))
      .mockResolvedValue(undefined);

    const matches = [
      makeFdMatch(1, 'France',  'Morocco',   '2026-06-28T19:00:00Z'),
      makeFdMatch(2, 'Brazil',  'Argentina', '2026-07-01T22:00:00Z'),
    ];

    const result = await service.enrichCompetition('WC', matches, 'sport-id');
    // First fixture: DB error → unmatched. Second: success → matched.
    expect(result.matched).toBe(1);
    expect(result.unmatched).toBe(1);
    expect(mockRepo.updateFixtureOdds).toHaveBeenCalledTimes(2);
  });

  it('returns skipped=false when odds client returns 0 events', async () => {
    mockOddsClient.getEvents.mockResolvedValue([]);
    const result = await service.enrichCompetition('WC', [], 'sport-id');
    expect(result.skipped).toBe(false);
  });
});
