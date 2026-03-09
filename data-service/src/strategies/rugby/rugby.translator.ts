import { Injectable } from '@nestjs/common';
import { IncidentTranslator } from '../../domain/ports/incident-translator';
import { UnifiedIncident } from '../../domain/models/unified-incident';
import { IncidentType } from '../../domain/models/incident-type.enum';

@Injectable()
export class RugbyTranslator implements IncidentTranslator {
  readonly sport = 'rugby';

  toUnified(raw: Record<string, unknown>): UnifiedIncident | null {
    const typeMap: Record<string, IncidentType> = {
      try: IncidentType.TRY,
      conversion: IncidentType.CONVERSION,
      drop_goal: IncidentType.DROP_GOAL,
      penalty_kick: IncidentType.PENALTY_KICK,
      yellow_card: IncidentType.YELLOW_CARD,
      red_card: IncidentType.RED_CARD,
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
      case IncidentType.TRY: return `${minute} TRY! ${player}`;
      case IncidentType.CONVERSION: return `${minute} Conversion - ${player}`;
      case IncidentType.DROP_GOAL: return `${minute} Drop goal - ${player}`;
      case IncidentType.PENALTY_KICK: return `${minute} Penalty kick - ${player}`;
      case IncidentType.YELLOW_CARD: return `${minute} Yellow card - ${player}`;
      case IncidentType.RED_CARD: return `${minute} RED CARD - ${player}`;
      default: return `${minute} ${incident.type}`;
    }
  }
}
