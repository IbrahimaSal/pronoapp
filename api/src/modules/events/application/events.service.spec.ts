import { FixtureWithRelations } from '../domain/contracts/event.repository.contract';
import { EventsService } from './events.service';

const fixture = (kickoffConfirmed: boolean): FixtureWithRelations => ({
  id: 'f1',
  externalId: '558431',
  startsAt: new Date('2027-01-24T00:00:00Z'),
  kickoffConfirmed,
  status: 'SCHEDULED',
  matchday: 21,
  round: 'REGULAR_SEASON',
  homeCompetitor: { name: 'SSC Napoli', logoUrl: null },
  awayCompetitor: { name: 'US Lecce', logoUrl: null },
  competition: { id: 'c1', externalId: 'SA', name: 'Serie A', country: 'Italy', logoUrl: null },
  sportSlug: 'football',
  homeScore: null,
  awayScore: null,
  minute: null,
  period: null,
  oddsHome: null,
  oddsDraw: null,
  oddsAway: null,
});

describe('EventsService — horaire à confirmer (US-113)', () => {
  const eventRepo = { findById: jest.fn(), findAll: jest.fn() };
  const service = new EventsService(eventRepo as any, {} as any, {} as any);

  it('expose kickoffConfirmed sur le détail d’un match', async () => {
    eventRepo.findById.mockResolvedValue(fixture(false));
    expect(await service.findById('f1')).toMatchObject({ kickoffConfirmed: false });
  });

  it('expose kickoffConfirmed sur les listes', async () => {
    eventRepo.findAll.mockResolvedValue([fixture(true), fixture(false)]);
    const events = await service.findAll({ competitionId: 'c1' });
    expect(events.map((e) => e.kickoffConfirmed)).toEqual([true, false]);
  });
});
