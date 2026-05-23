import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { APP_GUARD } from '@nestjs/core';

// Modules infrastructure
import { PrismaModule } from '../prisma/prisma.module';
import { SeedModule } from '../common/seed/seed.module';

// Modules métier
import { AuthModule } from '../modules/auth/auth.module';
import { UsersModule } from '../modules/users/users.module';
import { ProvidersModule } from '../modules/providers/providers.module';
import { EventsModule } from '../modules/events/events.module';
import { PredictionsModule } from '../modules/predictions/predictions.module';
import { ScoringModule } from '../modules/scoring/scoring.module';
import { LeaguesModule } from '../modules/leagues/leagues.module';
import { GamificationModule } from '../modules/gamification/gamification.module';
import { InsightsModule } from '../modules/insights/insights.module';
import { LiveModule } from '../modules/live/live.module';
import { AdminModule } from '../modules/admin/admin.module';
import { PresenceModule } from '../modules/presence/presence.module';

// Guards globaux
import { JwtAuthGuard } from '../modules/auth/guards/jwt-auth-guard';
import { RolesGuard } from '../common/guards/roles.guard';

@Module({
  imports: [
    // Configuration (variables d'environnement)
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    ScheduleModule.forRoot(),

    // Modules infrastructure
    PrismaModule,
    SeedModule,

    // Modules métier
    AuthModule,
    UsersModule,
    ProvidersModule,
    EventsModule,
    PredictionsModule,
    ScoringModule,
    LeaguesModule,
    GamificationModule,
    InsightsModule,
    LiveModule,
    AdminModule,
    PresenceModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    {
      provide: APP_GUARD,
      useClass: RolesGuard,
    },
  ],
})
export class AppModule {}
