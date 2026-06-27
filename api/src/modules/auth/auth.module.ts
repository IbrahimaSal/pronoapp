import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ConfigModule, ConfigService } from '@nestjs/config';

// Presentation
import { AuthController } from './presentation/auth.controller';

// Application
import { AuthService } from './application/auth.service';
import { RegisterUserUseCase } from './application/use-cases/register-user.use-case';
import { LoginUserUseCase } from './application/use-cases/login-user.use-case';
import { RefreshTokenUseCase } from './application/use-cases/refresh-token.use-case';

// Infrastructure
import { REFRESH_TOKEN_REPOSITORY } from './domain/contracts/refresh-token.repository.contract';
import { RefreshTokenPrismaRepository } from './infrastructure/refresh-token.prisma.repository';
import { JwtStrategy } from './strategies/jwt.strategy';
import { SuperAdminBootstrapService } from './application/bootstrap/superadmin-bootstrap.service';

// Modules externes
import { UsersModule } from '../users/users.module';
import { PrismaModule } from '../../prisma/prisma.module';
import { ProvidersModule } from '../providers/providers.module';

@Module({
  imports: [
    PrismaModule,
    UsersModule,
    ProvidersModule,
    PassportModule,
    ConfigModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        secret: configService.get<string>('JWT_SECRET'),
        signOptions: {
          expiresIn: configService.get('JWT_EXPIRATION', '15m'),
        },
      }),
      inject: [ConfigService],
    }),
  ],
  controllers: [AuthController],
  providers: [
    // Application Layer
    AuthService,
    RegisterUserUseCase,
    LoginUserUseCase,
    RefreshTokenUseCase,

    // Infrastructure Layer
    {
      provide: REFRESH_TOKEN_REPOSITORY,
      useClass: RefreshTokenPrismaRepository,
    },
    JwtStrategy,
    SuperAdminBootstrapService,
  ],
  exports: [AuthService, JwtModule],
})
export class AuthModule {}