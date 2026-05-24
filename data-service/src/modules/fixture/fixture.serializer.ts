import { Injectable } from '@nestjs/common';
import { SportType } from '@prisma/client-ds';

type Fixture = {
  id: string;
  external_id: string;
  home_name: string;
  away_name: string;
  home_logo?: string | null;
  away_logo?: string | null;
  scheduled_at: Date;
  status: string;
  home_score?: number | null;
  away_score?: number | null;
  minute?: number | null;
  period?: string | null;
  competition?: { id: string; name: string; country?: string | null };
  scores?: Array<{ period: string; home_score: number; away_score: number }>;
  events?: Array<{ type: string; minute?: number | null; player?: string | null; team_side?: string | null; detail?: string | null }>;
};

@Injectable()
export class FixtureSerializer {
  toResponse(fixture: Fixture, sport: SportType, liveHash?: Record<string, string>) {
    const base = {
      id: fixture.id,
      sport,
      externalId: fixture.external_id,
      competition: fixture.competition,
      home: {
        name: fixture.home_name,
        logo: fixture.home_logo,
        score: fixture.home_score,
      },
      away: {
        name: fixture.away_name,
        logo: fixture.away_logo,
        score: fixture.away_score,
      },
      scheduledAt: fixture.scheduled_at,
      status: fixture.status,
    };

    if (liveHash) {
      Object.assign(base.home, { score: parseInt(liveHash.homeScore ?? '0', 10) });
      Object.assign(base.away, { score: parseInt(liveHash.awayScore ?? '0', 10) });
      (base as any).live = {
        minute: liveHash.minute,
        period: liveHash.period,
        updatedAt: liveHash.updatedAt,
      };
    }

    switch (sport) {
      case 'FOOTBALL':
      case 'BASKETBALL':
        (base as any).periods = fixture.scores ?? [];
        break;
      case 'TENNIS':
        if (liveHash?.sets) {
          try {
            (base as any).sets = JSON.parse(liveHash.sets);
          } catch {
            (base as any).sets = fixture.scores ?? [];
          }
        } else {
          (base as any).sets = fixture.scores ?? [];
        }
        break;
      default: {
        const _exhaustive: never = sport;
        throw new Error(`toResponse: sport non géré: ${_exhaustive}`);
      }
    }

    if (fixture.events?.length) {
      (base as any).events = fixture.events;
    }

    return base;
  }
}
