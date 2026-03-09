import { Injectable } from '@nestjs/common';
import { IncidentTranslator } from '../../domain/ports/incident-translator';
import { UnifiedIncident } from '../../domain/models/unified-incident';
import { IncidentType } from '../../domain/models/incident-type.enum';

@Injectable()
export class FootballTranslator implements IncidentTranslator {
  readonly sport = 'football';

  toUnified(raw: Record<string, unknown>): UnifiedIncident | null {
    const typeMap: Record<string, IncidentType> = {
      goal: IncidentType.GOAL,
      own_goal: IncidentType.OWN_GOAL,
      yellow_card: IncidentType.YELLOW_CARD,
      red_card: IncidentType.RED_CARD,
      substitution: IncidentType.SUBSTITUTION,
      penalty_missed: IncidentType.PENALTY_MISSED,
      penalty_scored: IncidentType.PENALTY_SCORED,
      var: IncidentType.VAR_REVIEW,
    };

    const rawType = (raw['type'] as string)?.toLowerCase();
    const type = typeMap[rawType];
    if (!type) return null;

    return {
      eventId: String(raw['match_id'] ?? raw['event_id'] ?? ''),
      sport: this.sport,
      type,
      minute: raw['minute'] as number | undefined,
      player: raw['player_name'] as string | undefined,
      team: (raw['team_side'] as string) === 'home' ? 'home' : 'away',
      detail: raw['detail'] as string | undefined,
      occurredAt: new Date(),
    };
  }

  toText(incident: UnifiedIncident): string {
    const minute = incident.minute ? `${incident.minute}'` : '';
    const player = incident.player ?? 'Unknown';

    switch (incident.type) {
      case IncidentType.GOAL: return `${minute} GOAL! ${player}`;
      case IncidentType.OWN_GOAL: return `${minute} Own Goal (${player})`;
      case IncidentType.YELLOW_CARD: return `${minute} Yellow card - ${player}`;
      case IncidentType.RED_CARD: return `${minute} RED CARD - ${player}`;
      case IncidentType.SUBSTITUTION: return `${minute} Substitution: ${player}`;
      case IncidentType.PENALTY_SCORED: return `${minute} PENALTY SCORED! ${player}`;
      case IncidentType.PENALTY_MISSED: return `${minute} Penalty missed (${player})`;
      case IncidentType.VAR_REVIEW: return `${minute} VAR review`;
      default: return `${minute} ${incident.type}`;
    }
  }
}
