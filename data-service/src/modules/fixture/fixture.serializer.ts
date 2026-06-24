import { Injectable } from '@nestjs/common';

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
};

@Injectable()
export class FixtureSerializer {
  toResponse(fixture: Fixture, sport: string, liveHash?: Record<string, string>) {
    const base: Record<string, unknown> = {
      id: fixture.id,
      sport,
      externalId: fixture.external_id,
      competition: fixture.competition,
      home: {
        name: fixture.home_name,
        logo: fixture.home_logo,
        score: liveHash ? parseInt(liveHash.homeScore ?? '0', 10) : fixture.home_score,
      },
      away: {
        name: fixture.away_name,
        logo: fixture.away_logo,
        score: liveHash ? parseInt(liveHash.awayScore ?? '0', 10) : fixture.away_score,
      },
      scheduledAt: fixture.scheduled_at,
      status: fixture.status,
    };

    if (liveHash) {
      base.live = {
        minute: liveHash.minute,
        period: liveHash.period,
        updatedAt: liveHash.updatedAt,
      };
    }

    return base;
  }
}
