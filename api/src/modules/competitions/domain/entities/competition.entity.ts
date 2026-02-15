import { CompetitionType } from '@prisma/client';

export class Competition {
  constructor(
    public readonly id: string,
    public readonly sportId: string,
    public readonly name: string,
    public readonly slug: string,
    public readonly country: string | null,
    public readonly logoUrl: string | null,
    public readonly type: CompetitionType,
    public readonly isActive: boolean,
    public readonly createdAt: Date,
  ) {}

  static create(data: {
    id: string;
    sportId: string;
    name: string;
    slug: string;
    country?: string;
    logoUrl?: string;
    type?: CompetitionType;
  }): Competition {
    return new Competition(
      data.id,
      data.sportId,
      data.name,
      data.slug,
      data.country ?? null,
      data.logoUrl ?? null,
      data.type ?? 'LEAGUE',
      true,
      new Date(),
    );
  }

  static fromPersistence(data: {
    id: string;
    sport_id: string;
    name: string;
    slug: string;
    country: string | null;
    logo_url: string | null;
    type: CompetitionType;
    is_active: boolean;
    created_at: Date;
  }): Competition {
    return new Competition(
      data.id,
      data.sport_id,
      data.name,
      data.slug,
      data.country,
      data.logo_url,
      data.type,
      data.is_active,
      data.created_at,
    );
  }

  toJSON() {
    return {
      id: this.id,
      sportId: this.sportId,
      name: this.name,
      slug: this.slug,
      country: this.country,
      logoUrl: this.logoUrl,
      type: this.type,
      isActive: this.isActive,
      createdAt: this.createdAt,
    };
  }
}
