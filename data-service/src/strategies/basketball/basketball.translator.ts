import { Injectable } from '@nestjs/common';
import { IncidentTranslator } from '../../domain/ports/incident-translator';
import { UnifiedIncident } from '../../domain/models/unified-incident';
import { IncidentType } from '../../domain/models/incident-type.enum';

@Injectable()
export class BasketballTranslator implements IncidentTranslator {
  readonly sport = 'basketball';

  toUnified(raw: Record<string, unknown>): UnifiedIncident | null {
    const typeMap: Record<string, IncidentType> = {
      foul: IncidentType.FOUL,
      timeout: IncidentType.TIMEOUT,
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
    const player = incident.player ?? 'Unknown';
    switch (incident.type) {
      case IncidentType.FOUL: return `Foul on ${player}`;
      case IncidentType.TIMEOUT: return `Timeout`;
      default: return incident.type;
    }
  }
}
