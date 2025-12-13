import { Module } from '@nestjs/common';

// Infrastructure
import { UserPrismaRepository } from './infrastructure/user.prisma.repository';
import { USER_REPOSITORY } from './domain/contracts/user.repository.contract';

// Modules externes
import { PrismaModule } from '../../prisma/prisma.module';


@Module({
  imports: [PrismaModule],
  providers: [
    {
      provide: USER_REPOSITORY,
      useClass: UserPrismaRepository,
    },
  ],
  exports: [USER_REPOSITORY],
})
export class UsersModule {}