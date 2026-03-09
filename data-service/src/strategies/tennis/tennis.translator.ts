import { Injectable } from '@nestjs/common';
import { IncidentTranslator } from '../../domain/ports/incident-translator';
import { UnifiedIncident } from '../../domain/models/unified-incident';
import { IncidentType } from '../../domain/models/incident-type.enum';

@Injectable()
export class TennisTranslator implements IncidentTranslator {
  readonly sport = 'tennis';

  toUnified(raw: Record<string, unknown>): UnifiedIncident | null {
    const typeMap: Record<string, IncidentType> = {
      set_won: IncidentType.SET_WON,
      break_point: IncidentType.BREAK_POINT,
    };

    const rawType = (raw['type'] as string)?.toLowerCase();
    const type = typeMap[rawType];
    if (!type) return null;

    return {
      eventId: String(raw['match_id'] ?? raw['event_id'] ?? ''),
      sport: this.sport,
      type,
      player: raw['player_name'] as string | undefined,
      team: (raw['team_side'] as string) === 'home' ? 'home' : 'away',
      detail: raw['detail'] as string | undefined,
      occurredAt: new Date(),
    };
  }

  toText(incident: UnifiedIncident): string {
    const player = incident.player ?? 'Unknown';
    switch (incident.type) {
      case IncidentType.SET_WON: return `Set won by ${player}`;
      case IncidentType.BREAK_POINT: return `Break point - ${player}`;
      default: return incident.type;
    }
  }
}
