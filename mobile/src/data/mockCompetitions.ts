import { Competition } from '@matchflair/shared-types/competition.types';

export const mockCompetitions: Competition[] = [
  {
    id: '1',
    name: 'Football – Ligue 1',
    sport: 'Football',
    icon: '⚽',
    nextMatch: {
      id: 'm1',
      homeTeam: 'PSG',
      awayTeam: 'OM',
      homeTeamLogo: '🔵',
      awayTeamLogo: '⚪',
      startTime: new Date(Date.now() + 37 * 60 * 1000 + 46 * 1000), // 37 min 46s
    },
    predictionStatus: 'to_do',
    userRank: 64,
    successRate: 72,
    totalPredictions: 75,
  },
  {
    id: '2',
    name: 'Basketball NBA',
    sport: 'Basketball',
    icon: '🏀',
    nextMatch: {
      id: 'm2',
      homeTeam: 'Atlanta',
      awayTeam: 'Boston',
      startTime: new Date(Date.now() + 26 * 60 * 60 * 1000 + 12 * 60 * 1000), // Demain 02h 12min
    },
    predictionStatus: 'imminent',
    userRank: 64,
    successRate: 58,
    totalPredictions: 42,
  },
  {
    id: '3',
    name: 'Tennis – ATP 500',
    sport: 'Tennis',
    icon: '🎾',
    nextMatch: {
      id: 'm3',
      homeTeam: 'Sinner',
      awayTeam: 'Fritz',
      startTime: new Date(Date.now() + 41 * 60 * 60 * 1000), // Demain à 17h
    },
    predictionStatus: 'done',
    userRank: 52,
    successRate: 21,
    totalPredictions: 34,
  },
];
