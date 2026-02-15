import { CompetitorType } from '@prisma/client';

export class Competitor {
  constructor(
    public readonly id: string,
    public readonly sportId: string,
    public readonly name: string,
    public readonly shortName: string | null,
    public readonly logoUrl: string | null,
    public readonly type: CompetitorType,
    public readonly externalId: string | null,
    public readonly createdAt: Date,
  ) {}

  static create(data: {
    id: string;
    sportId: string;
    name: string;
    shortName?: string;
    logoUrl?: string;
    type?: CompetitorType;
    externalId?: string;
  }): Competitor {
    return new Competitor(
      data.id,
      data.sportId,
      data.name,
      data.shortName ?? null,
      data.logoUrl ?? null,
      data.type ?? 'TEAM',
      data.externalId ?? null,
      new Date(),
    );
  }

  static fromPersistence(data: {
    id: string;
    sport_id: string;
    name: string;
    short_name: string | null;
    logo_url: string | null;
    type: CompetitorType;
    external_id: string | null;
    created_at: Date;
  }): Competitor {
    return new Competitor(
      data.id,
      data.sport_id,
      data.name,
      data.short_name,
      data.logo_url,
      data.type,
      data.external_id,
      data.created_at,
    );
  }

  toJSON() {
    return {
      id: this.id,
      sportId: this.sportId,
      name: this.name,
      shortName: this.shortName,
      logoUrl: this.logoUrl,
      type: this.type,
      externalId: this.externalId,
      createdAt: this.createdAt,
    };
  }
}
