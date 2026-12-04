// TU (BUG-030) : verrouillage des règles d'une ligue au premier pronostic de ses membres depuis sa création.
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { LeaguesService } from './leagues.service';

const CREATED_AT = new Date('2026-12-01T10:00:00Z');
const RULE = { ruleId: 'r1', label: 'Score exact', minPoints: 0, maxPoints: 100, isEnabledGlobally: true };

function setup({ predictions = 0, role = 'ADMIN' as 'ADMIN' | 'MEMBER' | null, league = true } = {}) {
  const leagueRepo = {
    findById: jest.fn().mockResolvedValue(league ? { id: 'l1', createdAt: CREATED_AT } : null),
    getMemberRole: jest.fn().mockResolvedValue(role),
    getLeagueRules: jest.fn().mockResolvedValue([RULE]),
    upsertLeagueRules: jest.fn().mockResolvedValue(undefined),
  };
  const predictionRepo = { countLeaguePredictionsSince: jest.fn().mockResolvedValue(predictions) };
  const service = new LeaguesService(leagueRepo as never, predictionRepo as never);
  return { service, leagueRepo, predictionRepo };
}

describe('LeaguesService.updateLeagueRules', () => {
  it('enregistre tant qu\'aucun membre n\'a pronostiqué depuis la création de la ligue', async () => {
    const { service, leagueRepo, predictionRepo } = setup();
    await service.updateLeagueRules('u1', 'l1', [{ ruleId: 'r1', points: 50 }]);
    expect(predictionRepo.countLeaguePredictionsSince).toHaveBeenCalledWith('l1', CREATED_AT);
    expect(leagueRepo.upsertLeagueRules).toHaveBeenCalledWith('l1', [{ ruleId: 'r1', points: 50, isActive: null }]);
  });

  it('refuse avec le message de verrouillage dès un pronostic de membre', async () => {
    const { service, leagueRepo } = setup({ predictions: 1 });
    await expect(service.updateLeagueRules('u1', 'l1', [{ ruleId: 'r1', points: 50 }])).rejects.toThrow(
      new ForbiddenException('Scoring rules are locked once the first prediction is submitted'),
    );
    expect(leagueRepo.upsertLeagueRules).not.toHaveBeenCalled();
  });

  it('vérifie la ligue et le rôle avant de compter', async () => {
    const missing = setup({ league: false });
    await expect(missing.service.updateLeagueRules('u1', 'l1', [])).rejects.toBeInstanceOf(NotFoundException);
    const member = setup({ role: 'MEMBER', predictions: 1 });
    await expect(member.service.updateLeagueRules('u1', 'l1', [])).rejects.toThrow('Only league admins can update scoring rules');
    expect(missing.predictionRepo.countLeaguePredictionsSince).not.toHaveBeenCalled();
    expect(member.predictionRepo.countLeaguePredictionsSince).not.toHaveBeenCalled();
  });
});
