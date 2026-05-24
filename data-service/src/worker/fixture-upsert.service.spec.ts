import { FixtureUpsertService } from './fixture-upsert.service';
import { FixtureRepository } from './repositories/fixture.repository';
import { AdapterRegistry } from './adapters/adapter.registry';
import { FixtureStateMachine } from './state-machine/fixture.state-machine';
import { ISportAdapter } from './adapters/adapter.interface';
import { RawFixture } from '../allsportsapi/allsportsapi.service';
import { DsCompetition, DsFixture, DsSport, FixtureStatus } from '@prisma/client-ds';

// ─── Factories ───────────────────────────────────────────────────────────────

function makeSport(overrides: Partial<DsSport> = {}): DsSport {
  return {
    id: 'sport-1',
    slug: 'FOOTBALL',
    stale_watermark: null,
    created_at: new Date(),
    ...overrides,
  } as DsSport;
}

function makeCompetition(overrides: Partial<DsCompetition> = {}): DsCompetition {
  return {
    id: 'comp-1',
    sport_id: 'sport-1',
    external_id: 'league-42',
    name: 'Premier League',
    country: 'England',
    is_live_tracked: false,
    created_at: new Date(),
    ...overrides,
  } as DsCompetition;
}

function makeRaw(overrides: Partial<RawFixture> = {}): RawFixture {
  return {
    event_key: 100,
    event_date: '2026-03-21',
    event_time: '15:00',
    event_home_team: 'Arsenal',
    event_away_team: 'Chelsea',
    event_status: 'Not Started',
    event_live: '0',
    event_final_result: '- -',
    league_key: 'league-42',
    league_name: 'Premier League',
    country_name: 'England',
    ...overrides,
  } as RawFixture;
}

// ─── Mock helpers ─────────────────────────────────────────────────────────────

function makeAdapter(statusOverride: FixtureStatus = 'SCHEDULED'): ISportAdapter {
  return {
    toFixtureStatus:        jest.fn().mockReturnValue(statusOverride),
    toScheduledAt:          jest.fn().mockReturnValue(new Date('2026-03-21T15:00:00Z')),
    toParticipants:         jest.fn().mockReturnValue({ homeName: 'Arsenal', awayName: 'Chelsea' }),
    toLiveHash:             jest.fn().mockReturnValue({ status: statusOverride, homeScore: '0', awayScore: '0', minute: '', period: '', updatedAt: '' }),
    toCompetitionExternalId: jest.fn().mockReturnValue('league-42'),
    toCompetitionName:      jest.fn().mockReturnValue('Premier League'),
    toCompetitionCountry:   jest.fn().mockReturnValue('England'),
    toScores:               jest.fn().mockReturnValue([]),
    toEvents:               jest.fn().mockReturnValue([]),
  } as ISportAdapter;
}

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('FixtureUpsertService', () => {
  let service: FixtureUpsertService;
  let repo: jest.Mocked<FixtureRepository>;
  let adapters: jest.Mocked<AdapterRegistry>;
  let stateMachine: jest.Mocked<FixtureStateMachine>;

  beforeEach(() => {
    repo = {
      upsertSport:                  jest.fn().mockResolvedValue(makeSport()),
      upsertCompetition:            jest.fn().mockResolvedValue(makeCompetition()),
      findCompetitionByExternalId:  jest.fn().mockResolvedValue(makeCompetition()),
      findFixtureByExternalId:      jest.fn().mockResolvedValue(null),
      createFixture:                jest.fn().mockResolvedValue({} as DsFixture),
      updateFixtureStatus:          jest.fn().mockResolvedValue({} as DsFixture),
      updateFixtureLogos:           jest.fn().mockResolvedValue({} as DsFixture),
    } as unknown as jest.Mocked<FixtureRepository>;

    adapters = {
      get: jest.fn().mockReturnValue(makeAdapter()),
    } as unknown as jest.Mocked<AdapterRegistry>;

    stateMachine = {
      transition: jest.fn().mockResolvedValue(undefined),
    } as unknown as jest.Mocked<FixtureStateMachine>;

    service = new FixtureUpsertService(repo, adapters, stateMachine);
  });

  describe('new fixture', () => {
    it('creates a fixture when it does not exist', async () => {
      await service.upsertFixture('FOOTBALL', makeRaw());

      expect(repo.createFixture).toHaveBeenCalledTimes(1);
      expect(stateMachine.transition).not.toHaveBeenCalled();
    });

    it('sets home/away score to null when result is "- -"', async () => {
      await service.upsertFixture('FOOTBALL', makeRaw({ event_final_result: '- -' }));

      const call = repo.createFixture.mock.calls[0][0];
      expect(call.home_score).toBeNull();
      expect(call.away_score).toBeNull();
    });

    it('parses score when result is "2 - 1"', async () => {
      await service.upsertFixture('FOOTBALL', makeRaw({ event_final_result: '2 - 1' }));

      const call = repo.createFixture.mock.calls[0][0];
      expect(call.home_score).toBe(2);
      expect(call.away_score).toBe(1);
    });

    it('parses matchday from event_round', async () => {
      await service.upsertFixture('FOOTBALL', makeRaw({ event_round: 'Round 12' }));

      const call = repo.createFixture.mock.calls[0][0];
      expect(call.matchday).toBe(12);
    });

    it('sets matchday to null when event_round is absent', async () => {
      await service.upsertFixture('FOOTBALL', makeRaw({ event_round: undefined }));

      const call = repo.createFixture.mock.calls[0][0];
      expect(call.matchday).toBeNull();
    });
  });

  describe('skipLive flag', () => {
    it('skips fixture that is currently LIVE when skipLive=true (default)', async () => {
      repo.findFixtureByExternalId.mockResolvedValue({ id: 'fix-1', status: 'LIVE', home_score: null, away_score: null, home_logo: null, away_logo: null });

      await service.upsertFixture('FOOTBALL', makeRaw());

      expect(repo.createFixture).not.toHaveBeenCalled();
      expect(stateMachine.transition).not.toHaveBeenCalled();
    });

    it('processes LIVE fixture when skipLive=false', async () => {
      repo.findFixtureByExternalId.mockResolvedValue({ id: 'fix-1', status: 'LIVE', home_score: null, away_score: null, home_logo: null, away_logo: null });
      const adapter = makeAdapter('FINISHED');
      adapters.get.mockReturnValue(adapter);

      await service.upsertFixture('FOOTBALL', makeRaw(), { skipLive: false });

      expect(stateMachine.transition).toHaveBeenCalledWith('fix-1', 'FINISHED', expect.any(Object));
    });
  });

  describe('existing fixture — status transition', () => {
    it('calls stateMachine.transition when status changes', async () => {
      repo.findFixtureByExternalId.mockResolvedValue({ id: 'fix-1', status: 'SCHEDULED', home_score: null, away_score: null, home_logo: null, away_logo: null });
      const adapter = makeAdapter('FINISHED');
      adapters.get.mockReturnValue(adapter);

      await service.upsertFixture('FOOTBALL', makeRaw());

      expect(stateMachine.transition).toHaveBeenCalledWith('fix-1', 'FINISHED', expect.any(Object));
      expect(repo.createFixture).not.toHaveBeenCalled();
    });

    it('does nothing when status has not changed', async () => {
      repo.findFixtureByExternalId.mockResolvedValue({ id: 'fix-1', status: 'SCHEDULED', home_score: null, away_score: null, home_logo: null, away_logo: null });
      // adapter returns SCHEDULED (same as existing)

      await service.upsertFixture('FOOTBALL', makeRaw());

      expect(stateMachine.transition).not.toHaveBeenCalled();
      expect(repo.createFixture).not.toHaveBeenCalled();
    });

    it('backfills logos when existing fixture has no logo but API provides one', async () => {
      repo.findFixtureByExternalId.mockResolvedValue({ id: 'fix-1', status: 'SCHEDULED', home_score: null, away_score: null, home_logo: null, away_logo: null });
      const adapter = makeAdapter('SCHEDULED');
      (adapter.toParticipants as jest.Mock).mockReturnValue({ homeName: 'Arsenal', awayName: 'Chelsea', homeLogo: 'https://example.com/arsenal.png', awayLogo: 'https://example.com/chelsea.png' });
      adapters.get.mockReturnValue(adapter);

      const result = await service.upsertFixture('FOOTBALL', makeRaw());

      expect(result).toBe('updated');
      expect(repo.updateFixtureLogos).toHaveBeenCalledWith('fix-1', 'https://example.com/arsenal.png', 'https://example.com/chelsea.png');
      expect(stateMachine.transition).not.toHaveBeenCalled();
    });

    it('skips logo backfill when existing fixture already has a logo', async () => {
      repo.findFixtureByExternalId.mockResolvedValue({ id: 'fix-1', status: 'SCHEDULED', home_score: null, away_score: null, home_logo: 'https://existing.com/logo.png', away_logo: 'https://existing.com/away.png' });
      const adapter = makeAdapter('SCHEDULED');
      (adapter.toParticipants as jest.Mock).mockReturnValue({ homeName: 'Arsenal', awayName: 'Chelsea', homeLogo: 'https://example.com/arsenal.png', awayLogo: 'https://example.com/chelsea.png' });
      adapters.get.mockReturnValue(adapter);

      const result = await service.upsertFixture('FOOTBALL', makeRaw());

      expect(result).toBe('skipped');
      expect(repo.updateFixtureLogos).not.toHaveBeenCalled();
    });
  });

  describe('tennis — participant mapping', () => {
    it('uses event_first_player / event_second_player when home/away are absent', async () => {
      const tennisRaw = makeRaw({
        event_home_team: undefined,
        event_away_team: undefined,
        event_first_player: 'Djokovic',
        event_second_player: 'Federer',
      } as Partial<RawFixture>);

      const tennisAdapter = makeAdapter('SCHEDULED');
      (tennisAdapter.toParticipants as jest.Mock).mockReturnValue({
        homeName: 'Djokovic',
        awayName: 'Federer',
      });
      adapters.get.mockReturnValue(tennisAdapter);

      await service.upsertFixture('TENNIS', tennisRaw);

      const call = repo.createFixture.mock.calls[0][0];
      expect(call.home_name).toBe('Djokovic');
      expect(call.away_name).toBe('Federer');
    });
  });
});
