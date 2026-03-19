import { Injectable } from '@nestjs/common';
import { FixtureStatus, SportType } from '@prisma/client-ds';
import { PrismaService } from '../shared/prisma/prisma.service';
import { AllSportsApiService, RawFixture } from '../allsportsapi/allsportsapi.service';
import { AdapterRegistry } from './adapters/adapter.registry';
import { FixtureStateMachine } from './state-machine/fixture.state-machine';

@Injectable()
export class FixtureUpsertService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly adapters: AdapterRegistry,
    private readonly stateMachine: FixtureStateMachine,
  ) {}

  async upsertFixture(sport: SportType, raw: RawFixture, { skipLive = true } = {}): Promise<void> {
    const adapter = this.adapters.get(sport);
    const dbSport = await this.getOrCreateSport(sport);
    const competition = await this.getOrCreateCompetition(dbSport.id, raw, adapter);
    const participants = adapter.toParticipants(raw);
    const newStatus = adapter.toFixtureStatus(raw) as FixtureStatus;
    const scheduledAt = adapter.toScheduledAt(raw);
    const externalId = String(raw.event_key);

    const existing = await this.prisma.dsFixture.findFirst({
      where: { sport_id: dbSport.id, external_id: externalId },
    });

    if (skipLive && existing?.status === 'LIVE') return;

    if (!existing) {
      const [home, away] = (raw.event_final_result ?? '- -').split(' - ');
      const matchday = raw.event_round ? parseInt(raw.event_round.replace(/\D/g, ''), 10) || null : null;
      await this.prisma.dsFixture.create({
        data: {
          sport_id: dbSport.id,
          competition_id: competition.id,
          external_id: externalId,
          home_name: participants.homeName,
          away_name: participants.awayName,
          home_logo: participants.homeLogo,
          away_logo: participants.awayLogo,
          scheduled_at: scheduledAt,
          status: newStatus,
          home_score: parseInt(home?.trim() ?? '', 10) || null,
          away_score: parseInt(away?.trim() ?? '', 10) || null,
          matchday: isNaN(matchday!) ? null : matchday,
          round: raw.event_round ?? null,
        },
      });
    } else if (existing.status !== newStatus) {
      const liveHash = adapter.toLiveHash(raw);
      await this.stateMachine.transition(existing.id, newStatus, liveHash);
    }
  }

  async getOrCreateSport(slug: SportType) {
    return this.prisma.dsSport.upsert({
      where: { slug },
      update: {},
      create: { slug },
    });
  }

  async getOrCreateCompetition(sportId: string, raw: RawFixture, adapter: any) {
    const externalId = adapter.toCompetitionExternalId(raw);
    return this.prisma.dsCompetition.upsert({
      where: { sport_id_external_id: { sport_id: sportId, external_id: externalId } },
      update: { name: adapter.toCompetitionName(raw) },
      create: {
        sport_id: sportId,
        external_id: externalId,
        name: adapter.toCompetitionName(raw),
        country: adapter.toCompetitionCountry(raw),
      },
    });
  }
}
