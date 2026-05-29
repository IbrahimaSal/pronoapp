import { randomBytes } from 'crypto';
import {
  Inject,
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { randomUUID } from 'crypto';
import {
  LEAGUE_REPOSITORY,
  LeagueRepositoryContract,
} from '../domain/contracts/league.repository.contract';
import { League } from '../domain/entities/league.entity';

@Injectable()
export class LeaguesService {
  constructor(
    @Inject(LEAGUE_REPOSITORY)
    private readonly leagueRepo: LeagueRepositoryContract,
  ) {}

  async createLeague(input: {
    userId: string;
    name: string;
    description?: string;
    type?: 'PUBLIC' | 'PRIVATE';
    maxMembers?: number;
    competitionIds?: string[];
  }) {
    const inviteCode = await this.generateUniqueInviteCode();

    const league = League.create({
      id: randomUUID(),
      name: input.name,
      description: input.description,
      type: input.type,
      creatorId: input.userId,
      inviteCode,
      maxMembers: input.maxMembers,
    });

    const created = await this.leagueRepo.create(league);

    // Add creator as ADMIN
    await this.leagueRepo.addMember({
      id: randomUUID(),
      leagueId: created.id,
      userId: input.userId,
      role: 'ADMIN',
    });

    // Link seasons if provided
    if (input.competitionIds?.length) {
      await this.leagueRepo.addCompetitions(created.id, input.competitionIds);
    }

    return created.toJSON();
  }

  async joinLeague(userId: string, inviteCode: string) {
    const league = await this.leagueRepo.findByInviteCode(inviteCode.toUpperCase());
    if (!league) {
      throw new NotFoundException('Invalid invite code');
    }

    if (!league.isActive) {
      throw new BadRequestException('This league is no longer active');
    }

    const alreadyMember = await this.leagueRepo.isMember(league.id, userId);
    if (alreadyMember) {
      throw new BadRequestException('You are already a member of this league');
    }

    if (league.maxMembers) {
      const count = await this.leagueRepo.getMemberCount(league.id);
      if (count >= league.maxMembers) {
        throw new BadRequestException('This league is full');
      }
    }

    await this.leagueRepo.addMember({
      id: randomUUID(),
      leagueId: league.id,
      userId,
      role: 'MEMBER',
    });

    return league.toJSON();
  }

  async leaveLeague(userId: string, leagueId: string) {
    const league = await this.leagueRepo.findById(leagueId);
    if (!league) {
      throw new NotFoundException('League not found');
    }

    if (league.creatorId === userId) {
      throw new BadRequestException('League creator cannot leave the league');
    }

    const isMember = await this.leagueRepo.isMember(leagueId, userId);
    if (!isMember) {
      throw new BadRequestException('You are not a member of this league');
    }

    await this.leagueRepo.removeMember(leagueId, userId);
  }

  async getMyLeagues(userId: string) {
    const leagues = await this.leagueRepo.findByUserId(userId);
    return Promise.all(
      leagues.map(async (l) => {
        const competitions = await this.leagueRepo.findCompetitions(l.id);
        return { ...l.toJSON(), competitions };
      }),
    );
  }

  async getLeagueDetail(userId: string, leagueId: string) {
    const league = await this.leagueRepo.findById(leagueId);
    if (!league) {
      throw new NotFoundException('League not found');
    }

    const isMember = await this.leagueRepo.isMember(leagueId, userId);
    if (!isMember) {
      throw new ForbiddenException('You are not a member of this league');
    }

    const competitions = await this.leagueRepo.findCompetitions(leagueId);

    return { ...league.toJSON(), competitions };
  }

  async getLeagueSeasons(userId: string, leagueId: string) {
    const league = await this.leagueRepo.findById(leagueId);
    if (!league) {
      throw new NotFoundException('League not found');
    }

    const isMember = await this.leagueRepo.isMember(leagueId, userId);
    if (!isMember) {
      throw new ForbiddenException('You are not a member of this league');
    }

    return this.leagueRepo.findCompetitions(leagueId);
  }

  async updateSeasons(userId: string, leagueId: string, competitionIds: string[]) {
    const league = await this.leagueRepo.findById(leagueId);
    if (!league) {
      throw new NotFoundException('League not found');
    }

    if (league.creatorId !== userId) {
      throw new ForbiddenException('Only the league admin can update seasons');
    }

    await this.leagueRepo.removeAllCompetitions(leagueId);
    if (competitionIds.length) {
      await this.leagueRepo.addCompetitions(leagueId, competitionIds);
    }

    return this.leagueRepo.findCompetitions(leagueId);
  }

  async getAvailableCompetitions() {
    return this.leagueRepo.findAvailableCompetitions();
  }

  async getLeagueRules(userId: string, leagueId: string) {
    const league = await this.leagueRepo.findById(leagueId);
    if (!league) throw new NotFoundException('League not found');

    const isMember = await this.leagueRepo.isMember(leagueId, userId);
    if (!isMember) throw new ForbiddenException('You are not a member of this league');

    return this.leagueRepo.getLeagueRules(leagueId);
  }

  async updateLeagueRules(
    userId: string,
    leagueId: string,
    rules: Array<{ ruleId: string; points?: number | null; isActive?: boolean | null }>,
  ) {
    const league = await this.leagueRepo.findById(leagueId);
    if (!league) throw new NotFoundException('League not found');

    const role = await this.leagueRepo.getMemberRole(leagueId, userId);
    if (role !== 'ADMIN') throw new ForbiddenException('Only league admins can update scoring rules');

    const allRules = await this.leagueRepo.getLeagueRules(leagueId);
    const ruleMap = new Map(allRules.map((r) => [r.ruleId, r]));

    for (const input of rules) {
      const rule = ruleMap.get(input.ruleId);
      if (!rule) throw new BadRequestException(`Unknown rule: ${input.ruleId}`);

      if (input.points !== undefined && input.points !== null) {
        if (input.points < rule.minPoints || input.points > rule.maxPoints) {
          throw new BadRequestException(
            `Points for rule "${rule.label}" must be between ${rule.minPoints} and ${rule.maxPoints}`,
          );
        }
      }

      if (input.isActive === true && !rule.isEnabledGlobally) {
        throw new BadRequestException(`Rule "${rule.label}" is disabled globally and cannot be activated`);
      }
    }

    const normalised = rules.map((r) => ({
      ruleId: r.ruleId,
      points: r.points ?? null,
      isActive: r.isActive ?? null,
    }));

    await this.leagueRepo.upsertLeagueRules(leagueId, normalised);
    return this.leagueRepo.getLeagueRules(leagueId);
  }

  async resetLeagueRules(userId: string, leagueId: string) {
    const league = await this.leagueRepo.findById(leagueId);
    if (!league) throw new NotFoundException('League not found');

    const role = await this.leagueRepo.getMemberRole(leagueId, userId);
    if (role !== 'ADMIN') throw new ForbiddenException('Only league admins can reset scoring rules');

    await this.leagueRepo.resetLeagueRules(leagueId);
    return this.leagueRepo.getLeagueRules(leagueId);
  }

  async deleteLeague(userId: string, leagueId: string) {
    const league = await this.leagueRepo.findById(leagueId);
    if (!league) {
      throw new NotFoundException('League not found');
    }

    if (league.creatorId !== userId) {
      throw new ForbiddenException('Only the league creator can delete the league');
    }

    await this.leagueRepo.delete(leagueId);
  }

  async getLeaderboard(userId: string, leagueId: string) {
    const isMember = await this.leagueRepo.isMember(leagueId, userId);
    if (!isMember) {
      throw new ForbiddenException('You are not a member of this league');
    }

    return this.leagueRepo.findMembers(leagueId);
  }

  private async generateUniqueInviteCode(): Promise<string> {
    let code: string;
    let exists = true;

    while (exists) {
      code = randomBytes(4).toString('hex').toUpperCase();
      exists = await this.leagueRepo.inviteCodeExists(code);
    }

    return code!;
  }
}
