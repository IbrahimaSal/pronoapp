import { Injectable, NotFoundException } from '@nestjs/common';
import { InsightType } from '@prisma/client';
import { randomUUID } from 'crypto';
import { PrismaService } from '../../../prisma/prisma.service';
import { EventInsight } from '../domain/entities/event-insight.entity';

@Injectable()
export class InsightsService {
  constructor(private readonly prisma: PrismaService) {}

  async findByEvent(eventId: string) {
    const insights = await this.prisma.event_insights.findMany({
      where: { fixture_id: eventId },
      orderBy: { created_at: 'desc' },
    });
    return insights.map((i) => EventInsight.fromPersistence(i).toJSON());
  }

  async findAll(filters?: { sportSlug?: string; type?: InsightType }) {
    const insights = await this.prisma.event_insights.findMany({
      where: {
        ...(filters?.sportSlug && { sport_slug: filters.sportSlug }),
        ...(filters?.type && { type: filters.type }),
      },
      orderBy: { created_at: 'desc' },
      take: 50,
    });
    return insights.map((i) => EventInsight.fromPersistence(i).toJSON());
  }

  async create(input: {
    eventId?: string;
    sportSlug: string;
    type: InsightType;
    title: string;
    content: string;
    source?: string;
    sourceUrl?: string;
    reliability?: 'HIGH' | 'MEDIUM' | 'LOW';
    expiresAt?: Date;
  }) {
    const created = await this.prisma.event_insights.create({
      data: {
        id: randomUUID(),
        fixture_id: input.eventId ?? null,
        sport_slug: input.sportSlug,
        type: input.type,
        title: input.title,
        content: input.content,
        source: input.source ?? null,
        source_url: input.sourceUrl ?? null,
        reliability: input.reliability ?? 'MEDIUM',
        expires_at: input.expiresAt ?? null,
      },
    });
    return EventInsight.fromPersistence(created).toJSON();
  }
}
