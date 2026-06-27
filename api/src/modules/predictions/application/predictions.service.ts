import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import {
  PREDICTION_REPOSITORY,
  PredictionRepositoryContract,
  PaginatedPredictions,
} from '../domain/contracts/prediction.repository.contract';
import { CreatePredictionUseCase } from './use-cases/create-prediction.use-case';
import { PrismaService } from '../../../prisma/prisma.service';

export interface BreakdownEntry {
  ruleKey:   string;
  label:     string;
  points:    number;
  satisfied: boolean;
}

export interface LeagueMemberPrediction {
  userId:       string;
  displayName:  string;
  avatarUrl:    string | null;
  prediction:   { homeScore: number; awayScore: number } | null;
  pointsEarned: number | null;
  pointsLive:   number | null;
  breakdown:    BreakdownEntry[] | null;
  revealed:     boolean;
  isMe:         boolean;
}

export interface LeagueWithPredictions {
  leagueId:   string;
  leagueName: string;
  members:    LeagueMemberPrediction[];
}

@Injectable()
export class PredictionsService {
  constructor(
    @Inject(PREDICTION_REPOSITORY)
    private readonly predictionRepo: PredictionRepositoryContract,
    private readonly createPredictionUseCase: CreatePredictionUseCase,
    private readonly prisma: PrismaService,
  ) {}

  async createPrediction(input: {
    userId: string;
    fixtureId: string;
    leagueId?: string;
    prediction: Record<string, any>;
  }) {
    const pred = await this.createPredictionUseCase.execute(input);
    return pred.toJSON();
  }

  async getMyPredictions(userId: string, filters?: { fixtureId?: string }) {
    const preds = await this.predictionRepo.findByUser(userId, filters);
    return preds.map((p) => p.toJSON());
  }

  async getMyPredictionsPaginated(
    userId: string,
    filters: { sport?: string; scoringStatus?: string },
    page: number,
    pageSize = 20,
  ): Promise<PaginatedPredictions> {
    return this.predictionRepo.findByUserPaginated(userId, filters, page, pageSize);
  }

  async getMyPredictionsForEvents(userId: string, eventIds: string[]): Promise<Record<string, { prediction: Record<string, any>; submittedAt: Date | null; pointsEarned: number | null; pointsLive: number | null }>> {
    const preds = await this.predictionRepo.findByUserForFixtures(userId, eventIds);
    const result: Record<string, { prediction: Record<string, any>; submittedAt: Date | null; pointsEarned: number | null; pointsLive: number | null }> = {};
    for (const p of preds) {
      result[p.fixtureId] = { prediction: p.prediction, submittedAt: p.submittedAt, pointsEarned: p.pointsEarned, pointsLive: p.pointsLive };
    }
    return result;
  }

  async getLeaguesForFixture(userId: string, fixtureId: string): Promise<{ leagues: LeagueWithPredictions[] }> {
    const fixture = await this.prisma.dsFixture.findUnique({
      where:  { id: fixtureId },
      select: { id: true, scheduled_at: true },
    });
    if (!fixture) throw new NotFoundException('Fixture not found');

    const revealed = new Date() >= fixture.scheduled_at;

    // 1. Récupérer toutes les leagues du user
    const myLeagues = await this.prisma.league_members.findMany({
      where:   { user_id: userId },
      include: {
        league: {
          include: {
            members: {
              include: {
                user: {
                  select: { id: true, username: true, first_name: true, last_name: true, avatar_url: true },
                },
              },
            },
          },
        },
      },
    });

    if (myLeagues.length === 0) return { leagues: [] };

    const leagueIds = myLeagues.map(m => m.league.id);
    const allMemberIds = Array.from(new Set(
      myLeagues.flatMap(m => m.league.members.map(mm => mm.user_id)),
    ));

    // 2. Récupérer toutes les prédictions de ces membres pour ce fixture, dans ces leagues
    const predictions = await this.prisma.predictions.findMany({
      where: {
        fixture_id: fixtureId,
        user_id:    { in: allMemberIds },
        OR: [
          { league_id: { in: leagueIds } },
          { league_id: null }, // prédiction globale "no-league"
        ],
      },
      select: {
        user_id:       true,
        league_id:     true,
        prediction:    true,
        points_earned: true,
        points_live:   true,
        breakdown:     true,
      },
    });

    // 3. Indexer par (leagueId|null, userId)
    const predByKey = new Map<string, typeof predictions[number]>();
    for (const p of predictions) {
      predByKey.set(`${p.league_id ?? 'null'}|${p.user_id}`, p);
    }

    // 4. Construire la réponse par league
    const result: LeagueWithPredictions[] = myLeagues.map(({ league }) => {
      const members: LeagueMemberPrediction[] = league.members.map(m => {
        const pred = predByKey.get(`${league.id}|${m.user_id}`) ?? predByKey.get(`null|${m.user_id}`);
        const isMe = m.user_id === userId;
        const showPrediction = isMe || revealed;
        const displayName = m.user.username || `${m.user.first_name} ${m.user.last_name}`.trim();
        return {
          userId:       m.user_id,
          displayName,
          avatarUrl:    m.user.avatar_url,
          prediction:   showPrediction && pred
            ? { homeScore: (pred.prediction as any).homeScore, awayScore: (pred.prediction as any).awayScore }
            : null,
          pointsEarned: showPrediction ? pred?.points_earned ?? null : null,
          pointsLive:   showPrediction ? pred?.points_live ?? null : null,
          breakdown:    showPrediction ? (pred?.breakdown as unknown as BreakdownEntry[] | null) ?? null : null,
          revealed:     isMe || revealed,
          isMe,
        };
      });

      // Tri : par points décroissants (non-joués en bas), puis par displayName pour stabilité
      members.sort((a, b) => {
        const ap = a.pointsEarned ?? -Infinity;
        const bp = b.pointsEarned ?? -Infinity;
        if (bp !== ap) return bp - ap;
        return a.displayName.localeCompare(b.displayName, 'fr');
      });

      return {
        leagueId:   league.id,
        leagueName: league.name,
        members,
      };
    });

    return { leagues: result };
  }
}
