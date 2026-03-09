export type LiveStrategyMode = 'websocket' | 'polling';
export type LiveProvider = 'sportdevs' | 'api-sports' | 'thesportsdb';

export interface SportProviderConfig {
  live: LiveProvider;
  mode: LiveStrategyMode;
  fixtures: 'sportdevs' | 'api-sports';
}

export const SPORT_PROVIDER_CONFIG: Record<string, SportProviderConfig> = {
  football:   { live: 'api-sports',  mode: 'polling', fixtures: 'api-sports' },
  basketball: { live: 'api-sports',  mode: 'polling', fixtures: 'api-sports' },
  tennis:     { live: 'thesportsdb', mode: 'polling', fixtures: 'api-sports' },
  rugby:      { live: 'api-sports',  mode: 'polling', fixtures: 'api-sports' },
};

export const SUPPORTED_SPORTS = Object.keys(SPORT_PROVIDER_CONFIG);
