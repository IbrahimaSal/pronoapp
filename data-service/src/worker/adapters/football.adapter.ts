import { Injectable } from '@nestjs/common';
import { FixtureStatus } from '@prisma/client-ds';
import { RawFixture } from '../../allsportsapi/allsportsapi.service';
import {
  ISportAdapter,
  FixtureParticipants,
  FixtureScoreDto,
  FixtureEventDto,
} from './adapter.interface';
import { footballScheduledAt } from '../../shared/time/scheduled-at';

const FOOTBALL_FINISHED = new Set([
  'finished', 'ft', 'aet', 'pen',
  'after et', 'finished aet',
  'after pen.', 'after over time',
  'awarded',
]);

const FOOTBALL_CANCELLED = new Set([
  'cancelled', 'canceled', 'abandoned',
]);

@Injectable()
export class FootballAdapter implements ISportAdapter {
  toFixtureStatus(raw: RawFixture): FixtureStatus {
    if (raw.event_live === '1') return 'LIVE';

    const status = (raw.event_status ?? '').toLowerCase().trim();
    if (!status || status === 'scheduled' || status === 'not started') return 'SCHEDULED';
    if (FOOTBALL_FINISHED.has(status)) return 'FINISHED';
    if (FOOTBALL_CANCELLED.has(status)) return 'CANCELLED';
    if (status === 'postponed' || status === 'posponed') return 'POSTPONED';
    if (status === 'suspended' || status === 'interrupted') return 'SUSPENDED';

    // Numeric minute = live (e.g. "45", "90")
    if (/^\d+$/.test(status)) return 'LIVE';
    // Stoppage time = live (e.g. "45+2", "90+3")
    if (/^\d+\+\d+$/.test(status)) return 'LIVE';
    // Named in-game periods = live
    if (['1st half', '2nd half', 'first half', 'second half',
         'ht', 'half time', 'half-time',
         'extra time', 'et', 'break time', 'penalties'].includes(status)) return 'LIVE';

    return 'SCHEDULED';
  }

  toScheduledAt(raw: RawFixture): Date {
    return footballScheduledAt(raw);
  }

  toParticipants(raw: RawFixture): FixtureParticipants {
    return {
      homeName: raw.event_home_team,
      awayName: raw.event_away_team,
      homeLogo: raw.home_team_logo || raw.event_home_team_logo || undefined,
      awayLogo: raw.away_team_logo || raw.event_away_team_logo || undefined,
    };
  }

  toScores(raw: RawFixture): FixtureScoreDto[] {
    const scores: FixtureScoreDto[] = [];

    if (raw.event_halftime_result) {
      const parts = raw.event_halftime_result.split(' - ').map(Number);
      if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
        scores.push({ period: 'HT', homeScore: parts[0], awayScore: parts[1] });
      }
    }

    if (raw.event_final_result && raw.event_final_result !== '- -') {
      const parts = raw.event_final_result.split(' - ').map(Number);
      if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
        scores.push({ period: 'FT', homeScore: parts[0], awayScore: parts[1] });
      }
    }

    return scores;
  }

  toEvents(raw: RawFixture): FixtureEventDto[] {
    const events: FixtureEventDto[] = [];

    if (Array.isArray(raw.goalscorers)) {
      for (const g of raw.goalscorers) {
        const minute = g.time ? parseInt(g.time, 10) : undefined;
        if (g.home_scorer) {
          const isOwnGoal = g.info === 'own goal';
          const isPenalty = g.info === 'penalty';
          events.push({
            type: isOwnGoal ? 'OWN_GOAL' : isPenalty ? 'PENALTY_GOAL' : 'GOAL',
            minute: isNaN(minute!) ? undefined : minute,
            player: g.home_scorer,
            teamSide: 'home',
            detail: g.score,
          });
        }
        if (g.away_scorer) {
          const isOwnGoal = g.info === 'own goal';
          const isPenalty = g.info === 'penalty';
          events.push({
            type: isOwnGoal ? 'OWN_GOAL' : isPenalty ? 'PENALTY_GOAL' : 'GOAL',
            minute: isNaN(minute!) ? undefined : minute,
            player: g.away_scorer,
            teamSide: 'away',
            detail: g.score,
          });
        }
      }
    }

    if (Array.isArray(raw.cards)) {
      for (const c of raw.cards) {
        const minute = c.time ? parseInt(c.time, 10) : undefined;
        const cardType = (c.card ?? '').toLowerCase();
        const type = cardType.includes('red') ? 'RED_CARD' : 'YELLOW_CARD';
        if (c.home_fault) {
          events.push({ type, minute: isNaN(minute!) ? undefined : minute, player: c.home_fault, teamSide: 'home' });
        }
        if (c.away_fault) {
          events.push({ type, minute: isNaN(minute!) ? undefined : minute, player: c.away_fault, teamSide: 'away' });
        }
      }
    }

    return events;
  }

  toLiveHash(raw: RawFixture): Record<string, string> {
    // event_live_result carries the score during a live match (e.g. "1 - 2")
    // event_final_result is "- -" until the match ends
    const scoreStr = raw.event_live_result ?? raw.event_final_result ?? '- -';
    const [home, away] = scoreStr.split(' - ');
    const homeScore = home?.trim().replace('-', '0') ?? '0';
    const awayScore = away?.trim().replace('-', '0') ?? '0';
    return {
      status: this.toFixtureStatus(raw),
      homeScore,
      awayScore,
      minute: raw.event_status ?? '',
      period: raw.event_status ?? '',
      updatedAt: new Date().toISOString(),
    };
  }

  toCompetitionExternalId(raw: RawFixture): string {
    return String(raw.league_key ?? raw.league_name ?? 'unknown');
  }

  toCompetitionName(raw: RawFixture): string {
    return raw.league_name ?? 'Unknown';
  }

  toCompetitionCountry(raw: RawFixture): string {
    return raw.country_name ?? raw.league_country ?? '';
  }
}
