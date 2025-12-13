import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { RefreshTokenRepositoryContract } from '../domain/contracts/refresh-token.repository.contract';
import { RefreshToken } from '../domain/entities/refresh-token.entity';

/**
 * Implémentation Prisma du RefreshTokenRepository
 */
@Injectable()
export class RefreshTokenPrismaRepository
  implements RefreshTokenRepositoryContract
{
  constructor(private readonly prisma: PrismaService) {}

  async create(token: RefreshToken): Promise<RefreshToken> {
    const created = await this.prisma.refresh_tokens.create({
      data: {
        id: token.id,
        user_id: token.userId,
        token: token.token,
        expires_at: token.expiresAt,
      },
    });

    return RefreshToken.fromPersistence(created);
  }

  async findByToken(token: string): Promise<RefreshToken | null> {
    const refreshToken = await this.prisma.refresh_tokens.findFirst({
      where: {
        token,
        expires_at: {
          gt: new Date(), // Non expiré
        },
      },
    });

    return refreshToken ? RefreshToken.fromPersistence(refreshToken) : null;
  }

  async findByUserId(userId: string): Promise<RefreshToken[]> {
    const tokens = await this.prisma.refresh_tokens.findMany({
      where: { user_id: userId },
      orderBy: { created_at: 'desc' },
    });

    return tokens.map((t) => RefreshToken.fromPersistence(t));
  }

  async findActiveByUserId(userId: string): Promise<RefreshToken[]> {
    const tokens = await this.prisma.refresh_tokens.findMany({
      where: {
        user_id: userId,
        expires_at: {
          gt: new Date(),
        },
      },
      orderBy: { created_at: 'desc' },
    });

    return tokens.map((t) => RefreshToken.fromPersistence(t));
  }

  async delete(id: string): Promise<void> {
    await this.prisma.refresh_tokens.delete({
      where: { id },
    });
  }

  async deleteByToken(token: string): Promise<void> {
    await this.prisma.refresh_tokens.deleteMany({
      where: { token },
    });
  }

  async deleteByUserId(userId: string): Promise<void> {
    await this.prisma.refresh_tokens.deleteMany({
      where: { user_id: userId },
    });
  }

  async deleteExpired(): Promise<void> {
    await this.prisma.refresh_tokens.deleteMany({
      where: {
        expires_at: {
          lt: new Date(),
        },
      },
    });
  }

  async isValid(token: string): Promise<boolean> {
    const count = await this.prisma.refresh_tokens.count({
      where: {
        token,
        expires_at: {
          gt: new Date(),
        },
      },
    });
    return count > 0;
  }
}