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
import { EmailVerificationService } from './application/email-verification.service';
import { EMAIL_VERIFICATION_REPOSITORY } from './domain/contracts/email-verification.repository.contract';
import { EmailVerificationPrismaRepository } from './infrastructure/email-verification.prisma.repository';
import { MAIL_SENDER } from './domain/contracts/mail-sender.contract';
import { BrevoMailSender } from './infrastructure/brevo-mail-sender';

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
          expiresIn: configService.get('JWT_EXPIRATION', '2h'),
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
    EmailVerificationService,

    // Infrastructure Layer
    { provide: EMAIL_VERIFICATION_REPOSITORY, useClass: EmailVerificationPrismaRepository },
    { provide: MAIL_SENDER, useClass: BrevoMailSender },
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