import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BadgeRarity } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

export interface CreateBadgeDto {
  name: string;
  description: string;
  iconUrl?: string | null;
  sportSlug?: string | null;
  condition: Record<string, any>;
  rarity: BadgeRarity;
  isActive?: boolean;
}

export interface UpdateBadgeDto {
  name?: string;
  description?: string;
  iconUrl?: string | null;
  sportSlug?: string | null;
  condition?: Record<string, any>;
  rarity?: BadgeRarity;
  isActive?: boolean;
}

const RARITIES: BadgeRarity[] = ['COMMON', 'RARE', 'EPIC', 'LEGENDARY'];

@Injectable()
export class AdminBadgesService {
  constructor(private readonly prisma: PrismaService) {}

  async list() {
    const [badges, counts] = await Promise.all([
      this.prisma.badges.findMany({
        orderBy: [{ is_active: 'desc' }, { rarity: 'asc' }, { name: 'asc' }],
      }),
      this.prisma.user_badges.groupBy({
        by: ['badge_id'],
        _count: { badge_id: true },
      }),
    ]);

    const countMap = new Map(counts.map((c) => [c.badge_id, c._count.badge_id]));

    return badges.map((b) => ({
      id: b.id,
      name: b.name,
      description: b.description,
      iconUrl: b.icon_url,
      sportSlug: b.sport_slug,
      condition: b.condition,
      rarity: b.rarity,
      isActive: b.is_active,
      unlockCount: countMap.get(b.id) ?? 0,
      createdAt: b.created_at,
    }));
  }

  async create(dto: CreateBadgeDto) {
    this.validate(dto, true);

    const existing = await this.prisma.badges.findUnique({ where: { name: dto.name } });
    if (existing) throw new ConflictException('Un badge avec ce nom existe déjà');

    const badge = await this.prisma.badges.create({
      data: {
        name: dto.name,
        description: dto.description,
        icon_url: dto.iconUrl ?? null,
        sport_slug: dto.sportSlug ?? null,
        condition: dto.condition as any,
        rarity: dto.rarity,
        is_active: dto.isActive ?? true,
      },
    });

    return {
      id: badge.id,
      name: badge.name,
      description: badge.description,
      iconUrl: badge.icon_url,
      sportSlug: badge.sport_slug,
      condition: badge.condition,
      rarity: badge.rarity,
      isActive: badge.is_active,
      unlockCount: 0,
      createdAt: badge.created_at,
    };
  }

  async update(id: string, dto: UpdateBadgeDto) {
    const badge = await this.prisma.badges.findUnique({ where: { id } });
    if (!badge) throw new NotFoundException('Badge introuvable');

    this.validate(dto, false);

    if (dto.name && dto.name !== badge.name) {
      const conflict = await this.prisma.badges.findUnique({ where: { name: dto.name } });
      if (conflict) throw new ConflictException('Un badge avec ce nom existe déjà');
    }

    await this.prisma.badges.update({
      where: { id },
      data: {
        ...(dto.name !== undefined && { name: dto.name }),
        ...(dto.description !== undefined && { description: dto.description }),
        ...(dto.iconUrl !== undefined && { icon_url: dto.iconUrl }),
        ...(dto.sportSlug !== undefined && { sport_slug: dto.sportSlug }),
        ...(dto.condition !== undefined && { condition: dto.condition as any }),
        ...(dto.rarity !== undefined && { rarity: dto.rarity }),
        ...(dto.isActive !== undefined && { is_active: dto.isActive }),
      },
    });
  }

  async remove(id: string): Promise<{ softDeleted: boolean }> {
    const badge = await this.prisma.badges.findUnique({ where: { id } });
    if (!badge) throw new NotFoundException('Badge introuvable');

    const unlockCount = await this.prisma.user_badges.count({ where: { badge_id: id } });

    if (unlockCount > 0) {
      await this.prisma.badges.update({ where: { id }, data: { is_active: false } });
      return { softDeleted: true };
    }

    await this.prisma.badges.delete({ where: { id } });
    return { softDeleted: false };
  }

  private validate(dto: CreateBadgeDto | UpdateBadgeDto, isCreate: boolean) {
    if (isCreate) {
      const c = dto as CreateBadgeDto;
      if (!c.name?.trim()) throw new BadRequestException('Nom requis');
      if (!c.description?.trim()) throw new BadRequestException('Description requise');
      if (!c.rarity) throw new BadRequestException('Rareté requise');
      if (!c.condition || typeof c.condition !== 'object') {
        throw new BadRequestException('Condition JSON requise');
      }
    }

    if (dto.name !== undefined && dto.name.length > 100) {
      throw new BadRequestException('Nom trop long (max 100)');
    }
    if (dto.description !== undefined && dto.description.length > 500) {
      throw new BadRequestException('Description trop longue (max 500)');
    }
    if (dto.iconUrl !== undefined && dto.iconUrl && dto.iconUrl.length > 500) {
      throw new BadRequestException('URL d’icône trop longue (max 500)');
    }
    if (dto.rarity !== undefined && !RARITIES.includes(dto.rarity)) {
      throw new BadRequestException('Rareté invalide');
    }
    if (dto.condition !== undefined) {
      if (typeof dto.condition !== 'object' || Array.isArray(dto.condition)) {
        throw new BadRequestException('Condition doit être un objet JSON');
      }
      if (!dto.condition.type || typeof dto.condition.type !== 'string') {
        throw new BadRequestException('Condition.type requis');
      }
    }
  }
}
