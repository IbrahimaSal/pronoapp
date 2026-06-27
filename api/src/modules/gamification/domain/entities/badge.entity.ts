import { BadgeRarity } from '@prisma/client';

export class Badge {
  constructor(
    public readonly id: string,
    public readonly name: string,
    public readonly description: string,
    public readonly iconUrl: string | null,
    public readonly sportId: string | null,
    public readonly condition: Record<string, any>,
    public readonly rarity: BadgeRarity,
    public readonly isActive: boolean,
    public readonly createdAt: Date,
  ) {}

  static fromPersistence(data: {
    id: string;
    name: string;
    description: string;
    icon_url: string | null;
    sport_slug: string | null;
    condition: any;
    rarity: BadgeRarity;
    is_active: boolean;
    created_at: Date;
  }): Badge {
    return new Badge(
      data.id,
      data.name,
      data.description,
      data.icon_url,
      data.sport_slug,
      data.condition as Record<string, any>,
      data.rarity,
      data.is_active,
      data.created_at,
    );
  }

  toJSON() {
    return {
      id: this.id,
      name: this.name,
      description: this.description,
      iconUrl: this.iconUrl,
      sportId: this.sportId,
      condition: this.condition,
      rarity: this.rarity,
      isActive: this.isActive,
      createdAt: this.createdAt,
    };
  }
}
