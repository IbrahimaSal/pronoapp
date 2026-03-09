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
import { SportsModule } from '../modules/sports/sports.module';
import { CompetitionsModule } from '../modules/competitions/competitions.module';
import { CompetitorsModule } from '../modules/competitors/competitors.module';
import { EventsModule } from '../modules/events/events.module';
import { PredictionsModule } from '../modules/predictions/predictions.module';
import { ScoringModule } from '../modules/scoring/scoring.module';
import { LeaguesModule } from '../modules/leagues/leagues.module';
import { GamificationModule } from '../modules/gamification/gamification.module';
import { InsightsModule } from '../modules/insights/insights.module';
import { ExternalApiModule } from '../modules/external-api/external-api.module';
import { LiveModule } from '../modules/live/live.module';

// Guards globaux
import { JwtAuthGuard } from '../modules/auth/guards/jwt-auth-guard';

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
    SportsModule,
    CompetitionsModule,
    CompetitorsModule,
    EventsModule,
    PredictionsModule,
    ScoringModule,
    LeaguesModule,
    GamificationModule,
    InsightsModule,
    ExternalApiModule,
    LiveModule,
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
