import { Injectable } from '@nestjs/common';
import { FixtureStatus } from '@prisma/client-ds';
import { RawFixture, TennisSet } from '../../allsportsapi/allsportsapi.service';
import {
  ISportAdapter,
  FixtureParticipants,
  FixtureScoreDto,
  FixtureEventDto,
} from './adapter.interface';
import { tennisScheduledAt } from '../../shared/time/scheduled-at';

const TENNIS_FINISHED = new Set([
  'finished', 'ft', 'after over time',
  'walk over', 'w/o', 'retired', 'default',
]);

@Injectable()
export class TennisAdapter implements ISportAdapter {
  toFixtureStatus(raw: RawFixture): FixtureStatus {
    if (raw.event_live === '1') return 'LIVE';

    // event_winner is set by AllSports only when the match has a definitive result —
    // catches terminal statuses (Walk Over, Retired…) even if the explicit list below is incomplete
    if (raw.event_winner === 'First Player' || raw.event_winner === 'Second Player') return 'FINISHED';

    const status = (raw.event_status ?? '').trim().toLowerCase();
    if (!status || status === 'not started') return 'SCHEDULED';
    if (TENNIS_FINISHED.has(status)) return 'FINISHED';
    if (status === 'postponed') return 'POSTPONED';
    if (status === 'cancelled' || status === 'canceled') return 'CANCELLED';
    if (status === 'suspended' || status === 'interrupted') return 'SUSPENDED';

    return 'SCHEDULED';
  }

  toScheduledAt(raw: RawFixture): Date {
    return tennisScheduledAt(raw);
  }

  toParticipants(raw: RawFixture): FixtureParticipants {
    // AllSports tennis: event_first_player = HOME
    return {
      homeName: raw.event_home_team ?? (raw as any).event_first_player ?? '',
      awayName: raw.event_away_team ?? (raw as any).event_second_player ?? '',
      homeLogo: (raw.event_home_team_logo ?? raw.event_first_player_logo) || undefined,
      awayLogo: (raw.event_away_team_logo ?? raw.event_second_player_logo) || undefined,
    };
  }

  toScores(raw: RawFixture): FixtureScoreDto[] {
    const scores: FixtureScoreDto[] = [];
    const sets = (raw.scores as TennisSet[] | undefined) ?? (raw.event_sets as TennisSet[] | undefined);
    if (!Array.isArray(sets)) return scores;

    sets.forEach((set, i) => {
      const home = parseInt(set.score_first, 10);
      const away = parseInt(set.score_second, 10);
      if (!isNaN(home) && !isNaN(away)) {
        scores.push({ period: `Set ${i + 1}`, homeScore: home, awayScore: away });
      }
    });

    return scores;
  }

  toEvents(raw: RawFixture): FixtureEventDto[] {
    const events: FixtureEventDto[] = [];
    const sets = (raw.scores as TennisSet[] | undefined) ?? (raw.event_sets as TennisSet[] | undefined);
    if (!Array.isArray(sets)) return events;

    sets.forEach((set, i) => {
      const home = parseInt(set.score_first, 10);
      const away = parseInt(set.score_second, 10);
      if (!isNaN(home) && !isNaN(away)) {
        const winner = home > away ? 'home' : 'away';
        events.push({ type: 'SET_WON', detail: `Set ${i + 1}`, teamSide: winner });
      }
    });

    return events;
  }

  toEventsJson(raw: RawFixture): Record<string, unknown> | null {
    const pbp = raw.pointbypoint;
    if (!Array.isArray(pbp) || pbp.length === 0) return null;

    const homePlayer = raw.event_first_player as string | undefined ?? raw.event_home_team;
    const awayPlayer = raw.event_second_player as string | undefined ?? raw.event_away_team;
    const sideOf = (name: string | null): 'home' | 'away' | null => {
      if (!name) return null;
      if (name === homePlayer) return 'home';
      if (name === awayPlayer) return 'away';
      return null;
    };

    const events: Record<string, unknown>[] = [];

    for (const game of pbp) {
      if (game.serve_winner === null) continue;

      const setNumber = parseInt(String(game.set_number).replace(/\D/g, ''), 10) || 1;
      const gameNumber = parseInt(game.number_game, 10) || 1;

      events.push({
        type: 'GAME_WON',
        setNumber,
        gameNumber,
        winnerSide: sideOf(game.serve_winner),
        isBreak: game.serve_lost !== null,
        setScore: (game.score ?? '').replace(' - ', '-'),
      });

      for (const point of (game.points ?? [])) {
        if (point.break_point == null && point.set_point == null && point.match_point == null) continue;

        const isMatchPoint = point.match_point != null;
        const isSetPoint   = !isMatchPoint && point.set_point != null;
        const isBreakPoint = !isMatchPoint && !isSetPoint;
        const indicator    = isMatchPoint ? point.match_point : isSetPoint ? point.set_point : point.break_point;

        events.push({
          type: 'KEY_POINT',
          setNumber,
          gameNumber,
          pointScore:   (point.score ?? '').replace(' - ', '-'),
          isBreakPoint,
          isSetPoint,
          isMatchPoint,
          winnerSide: sideOf(indicator),
        });
      }
    }

    return { events };
  }

  toStatsJson(raw: RawFixture): Record<string, unknown> | null {
    const stats = (raw as any).statistics;
    if (!Array.isArray(stats) || stats.length === 0) return null;
    return { tennis_stats: stats };
  }

  toLineupsJson(_raw: RawFixture): null {
    return null;
  }

  toLiveHash(raw: RawFixture): Record<string, string> {
    const scoreStr = raw.event_live_result ?? raw.event_final_result ?? '- -';
    const [home, away] = scoreStr.split(' - ');
    const sets = (raw.scores as TennisSet[] | undefined) ?? (raw.event_sets as TennisSet[] | undefined);
    const currentSet = sets ? `Set ${sets.length}` : '';
    const setsData = (sets ?? []).map((s, i) => ({
      period: `Set ${i + 1}`,
      home_score: parseInt(s.score_first, 10) || 0,
      away_score: parseInt(s.score_second, 10) || 0,
    }));
    return {
      status: this.toFixtureStatus(raw),
      homeScore: home?.trim().replace('-', '0') ?? '0',
      awayScore: away?.trim().replace('-', '0') ?? '0',
      period: currentSet,
      sets: JSON.stringify(setsData),
      updatedAt: new Date().toISOString(),
    };
  }

  toCompetitionExternalId(raw: RawFixture): string {
    return String(raw.league_key ?? raw.league_name ?? raw.country_name ?? 'unknown');
  }

  toCompetitionName(raw: RawFixture): string {
    return raw.league_name ?? raw.country_name ?? 'Unknown';
  }

  toCompetitionCountry(raw: RawFixture): string {
    return raw.country_name ?? '';
  }
}
