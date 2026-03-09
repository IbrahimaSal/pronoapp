import { UnifiedIncident } from '../models/unified-incident';

export interface IncidentTranslator {
  readonly sport: string;

  toUnified(raw: unknown): UnifiedIncident | null;
  toText(incident: UnifiedIncident): string;
}
