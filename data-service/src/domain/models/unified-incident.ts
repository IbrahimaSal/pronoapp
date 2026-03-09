import { IncidentType } from './incident-type.enum';

export interface UnifiedIncident {
  eventId: string;
  sport: string;
  type: IncidentType;
  minute?: number;
  player?: string;
  team: 'home' | 'away';
  detail?: string;
  occurredAt: Date;
}
