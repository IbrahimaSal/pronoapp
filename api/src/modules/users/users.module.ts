import { Module } from '@nestjs/common';

// Presentation


// Application

// Infrastructure
import { UserPrismaRepository } from './infrastructure/user.prisma.repository';
import { USER_REPOSITORY } from './domain/contracts/user.repository.contract';
import { PrismaModule } from '../../prisma/prisma.module';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';

// Modules externes


@Module({
  imports: [PrismaModule],
  controllers: [UsersController],
  providers: [
    UsersService,
    {
      provide: USER_REPOSITORY,
      useClass: UserPrismaRepository,
    },
  ],
  exports: [USER_REPOSITORY, UsersService],
})
export class UsersModule {}