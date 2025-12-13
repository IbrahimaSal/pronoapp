import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';

// Modules métier
import { PrismaModule } from '../prisma/prisma.module';
import { AuthModule } from '../modules/auth/auth.module';
import { UsersModule } from '../modules/users/users.module';
import { ProvidersModule } from '../modules/providers/providers.module';

// Guards globaux
import { JwtAuthGuard } from '../modules/auth/guards/jwt-auth-guard';

@Module({
  imports: [
    // Configuration (variables d'environnement)
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),

    // Modules infrastructure
    PrismaModule,

    // Modules métier
    AuthModule,
    UsersModule,
    ProvidersModule,
  ],
  providers: [
    // Appliquer JwtAuthGuard globalement (sauf routes @Public())
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
  ],
})
export class AppModule {}