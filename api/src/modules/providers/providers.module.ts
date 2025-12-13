import { Module } from '@nestjs/common';

// Infrastructure
import { ProviderPrismaRepository } from './infrastructure/provider.prisma.repository';
import { PROVIDER_REPOSITORY } from './domain/provider.repository.contract';

// Modules externes
import { PrismaModule } from '../../prisma/prisma.module';


@Module({
  imports: [PrismaModule],
  providers: [
    {
      provide: PROVIDER_REPOSITORY,
      useClass: ProviderPrismaRepository,
    },
  ],
  exports: [PROVIDER_REPOSITORY],
})
export class ProvidersModule {}