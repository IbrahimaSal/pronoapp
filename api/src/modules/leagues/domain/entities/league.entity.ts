import { LeagueType } from '@prisma/client';

export class League {
  constructor(
    public readonly id: string,
    public readonly name: string,
    public readonly description: string | null,
    public readonly avatarUrl: string | null,
    public readonly type: LeagueType,
    public readonly creatorId: string,
    public readonly inviteCode: string | null,
    public readonly maxMembers: number | null,
    public readonly settings: Record<string, any>,
    public readonly isActive: boolean,
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
  ) {}

  static create(data: {
    id: string;
    name: string;
    description?: string;
    type?: LeagueType;
    creatorId: string;
    inviteCode: string;
    maxMembers?: number;
    settings?: Record<string, any>;
  }): League {
    const now = new Date();
    return new League(
      data.id,
      data.name,
      data.description ?? null,
      null,
      data.type ?? 'PRIVATE',
      data.creatorId,
      data.inviteCode,
      data.maxMembers ?? null,
      data.settings ?? {},
      true,
      now,
      now,
    );
  }

  static fromPersistence(data: {
    id: string;
    name: string;
    description: string | null;
    avatar_url: string | null;
    type: LeagueType;
    creator_id: string;
    invite_code: string | null;
    max_members: number | null;
    settings: any;
    is_active: boolean;
    created_at: Date;
    updated_at: Date;
  }): League {
    return new League(
      data.id,
      data.name,
      data.description,
      data.avatar_url,
      data.type,
      data.creator_id,
      data.invite_code,
      data.max_members,
      data.settings as Record<string, any>,
      data.is_active,
      data.created_at,
      data.updated_at,
    );
  }

  toJSON() {
    return {
      id: this.id,
      name: this.name,
      description: this.description,
      avatarUrl: this.avatarUrl,
      type: this.type,
      creatorId: this.creatorId,
      inviteCode: this.inviteCode,
      maxMembers: this.maxMembers,
      settings: this.settings,
      isActive: this.isActive,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }
}
