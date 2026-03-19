import { Injectable } from '@nestjs/common';
import { FixtureStatus } from '@prisma/client-ds';
import { RawFixture } from '../../allsportsapi/allsportsapi.service';
import {
  ISportAdapter,
  FixtureParticipants,
  FixtureScoreDto,
  FixtureEventDto,
} from './adapter.interface';

const ALLSPORTS_FINISHED = new Set([
  'After Over Time',
  'After Extra Time',
  'Finished',
  'FT',
  'AOT',
  'AET',
]);

@Injectable()
export class BasketballAdapter implements ISportAdapter {
  toFixtureStatus(raw: RawFixture): FixtureStatus {
    if (raw.event_live === '1') return 'LIVE';

    const status = (raw.event_status ?? '').trim();
    if (!status || status === 'Not Started') return 'SCHEDULED';
    if (ALLSPORTS_FINISHED.has(status)) return 'FINISHED';
    if (status === 'Postponed') return 'POSTPONED';
    if (status === 'Cancelled' || status === 'Canceled') return 'CANCELLED';
    if (status === 'Suspended' || status === 'Interrupted') return 'SUSPENDED';

    // Quarter live (e.g. "Q1", "Q2", "HT")
    if (/^(Q[1-4]|HT|OT)$/.test(status)) return 'LIVE';

    return 'SCHEDULED';
  }

  toScheduledAt(raw: RawFixture): Date {
    const dateStr = `${raw.event_date}T${raw.event_time ?? '00:00'}:00Z`;
    const d = new Date(dateStr);
    return isNaN(d.getTime()) ? new Date() : d;
  }

  toParticipants(raw: RawFixture): FixtureParticipants {
    return {
      homeName: raw.event_home_team,
      awayName: raw.event_away_team,
      homeLogo: raw.event_home_team_logo || undefined,
      awayLogo: raw.event_away_team_logo || undefined,
    };
  }

  toScores(raw: RawFixture): FixtureScoreDto[] {
    const scores: FixtureScoreDto[] = [];
    const rawScores = raw.scores as Record<string, string[]> | undefined;
    if (!rawScores) return scores;

    const periods: [string, string][] = [
      ['1stQuarter', 'Q1'],
      ['2ndQuarter', 'Q2'],
      ['3rdQuarter', 'Q3'],
      ['4thQuarter', 'Q4'],
      ['overTime', 'OT'],
    ];

    for (const [key, label] of periods) {
      const quarterScores = rawScores[key];
      if (Array.isArray(quarterScores) && quarterScores.length === 2) {
        const home = parseInt(quarterScores[0], 10);
        const away = parseInt(quarterScores[1], 10);
        if (!isNaN(home) && !isNaN(away)) {
          scores.push({ period: label, homeScore: home, awayScore: away });
        }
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
    const rawScores = raw.scores as Record<string, string[]> | undefined;
    if (!rawScores) return events;

    const periods: [string, string][] = [
      ['1stQuarter', 'Q1'],
      ['2ndQuarter', 'Q2'],
      ['3rdQuarter', 'Q3'],
      ['4thQuarter', 'Q4'],
    ];

    for (const [key, label] of periods) {
      if (rawScores[key]) {
        events.push({ type: 'QUARTER_END', detail: label });
      }
    }

    return events;
  }

  toLiveHash(raw: RawFixture): Record<string, string> {
    const scoreStr = raw.event_live_result ?? raw.event_final_result ?? '- -';
    const [home, away] = scoreStr.split(' - ');
    return {
      status: this.toFixtureStatus(raw),
      homeScore: home?.trim().replace('-', '0') ?? '0',
      awayScore: away?.trim().replace('-', '0') ?? '0',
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
