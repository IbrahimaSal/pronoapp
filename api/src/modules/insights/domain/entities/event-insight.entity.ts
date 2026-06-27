import { InsightType, Reliability } from '@prisma/client';

export class EventInsight {
  constructor(
    public readonly id: string,
    public readonly fixtureId: string | null,
    public readonly sportSlug: string,
    public readonly type: InsightType,
    public readonly title: string,
    public readonly content: string,
    public readonly source: string | null,
    public readonly sourceUrl: string | null,
    public readonly reliability: Reliability,
    public readonly expiresAt: Date | null,
    public readonly createdAt: Date,
  ) {}

  static fromPersistence(data: {
    id: string;
    fixture_id: string | null;
    sport_slug: string;
    type: InsightType;
    title: string;
    content: string;
    source: string | null;
    source_url: string | null;
    reliability: Reliability;
    expires_at: Date | null;
    created_at: Date;
  }): EventInsight {
    return new EventInsight(
      data.id,
      data.fixture_id,
      data.sport_slug,
      data.type,
      data.title,
      data.content,
      data.source,
      data.source_url,
      data.reliability,
      data.expires_at,
      data.created_at,
    );
  }

  toJSON() {
    return {
      id: this.id,
      fixtureId: this.fixtureId,
      sportSlug: this.sportSlug,
      type: this.type,
      title: this.title,
      content: this.content,
      source: this.source,
      sourceUrl: this.sourceUrl,
      reliability: this.reliability,
      expiresAt: this.expiresAt,
      createdAt: this.createdAt,
    };
  }
}
