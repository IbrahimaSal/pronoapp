import { SportAdapter } from './adapter.interface';
import { footballAdapter } from './football.adapter';
import { FdMatch } from '../../footballdata/football-data.types';

// Registry maps sport slug → adapter instance
const REGISTRY: Record<string, SportAdapter<any>> = {
  FOOTBALL: footballAdapter,
};

export function getAdapter(sport: string): SportAdapter<FdMatch> {
  const adapter = REGISTRY[sport.toUpperCase()];
  if (!adapter) throw new Error(`No adapter registered for sport: ${sport}`);
  return adapter;
}
