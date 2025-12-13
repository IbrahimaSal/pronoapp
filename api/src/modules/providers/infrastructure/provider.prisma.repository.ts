import { Injectable } from '@nestjs/common';
import { UserProvider } from '../entities/providers-entity';
import { ProviderRepositoryContract } from '../domain/provider.repository.contract';
import { PrismaService } from '../../../prisma/prisma.service';

/**
 * Implémentation Prisma du ProviderRepository
 */
@Injectable()
export class ProviderPrismaRepository implements ProviderRepositoryContract {
  constructor(private readonly prisma: PrismaService) {}

  async create(provider: UserProvider): Promise<UserProvider> {
    const created = await this.prisma.user_providers.create({
      data: {
        id: provider.id,
        user_id: provider.userId,
        provider: provider.provider,
        access_token: provider.accessToken,
        refresh_token: provider.refreshToken,
      },
    });

    return UserProvider.fromPersistence(created);
  }

  async findByUserAndProvider(
    userId: string,
    provider: string,
  ): Promise<UserProvider | null> {
    const userProvider = await this.prisma.user_providers.findFirst({
      where: {
        user_id: userId,
        provider,
      },
    });

    return userProvider ? UserProvider.fromPersistence(userProvider) : null;
  }

  async findByUserId(userId: string): Promise<UserProvider[]> {
    const providers = await this.prisma.user_providers.findMany({
      where: { user_id: userId },
      orderBy: { created_at: 'desc' },
    });

    return providers.map((p) => UserProvider.fromPersistence(p));
  }

  async updateTokens(
    userId: string,
    provider: string,
    accessToken?: string,
    refreshToken?: string,
  ): Promise<void> {
    await this.prisma.user_providers.updateMany({
      where: {
        user_id: userId,
        provider,
      },
      data: {
        ...(accessToken && { access_token: accessToken }),
        ...(refreshToken && { refresh_token: refreshToken }),
      },
    });
  }

  async delete(id: string): Promise<void> {
    await this.prisma.user_providers.delete({
      where: { id },
    });
  }

  async deleteByUserId(userId: string): Promise<void> {
    await this.prisma.user_providers.deleteMany({
      where: { user_id: userId },
    });
  }

  async hasProvider(userId: string, provider: string): Promise<boolean> {
    const count = await this.prisma.user_providers.count({
      where: {
        user_id: userId,
        provider,
      },
    });
    return count > 0;
  }
}