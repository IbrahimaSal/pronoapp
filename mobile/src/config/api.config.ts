import { Platform } from 'react-native';

const PRODUCTION_API_URL = 'https://api.matchflair.app';
const PRODUCTION_DS_URL  = 'https://live.matchflair.app';

const DEV_BASE_URL = Platform.OS === 'android' ? 'http://10.0.2.2:3000' : 'http://localhost:3000';
const DEV_DS_URL   = Platform.OS === 'android' ? 'http://10.0.2.2:3001' : 'http://localhost:3001';

// API Configuration
export const API_CONFIG = {
  BASE_URL: __DEV__ ? DEV_BASE_URL : PRODUCTION_API_URL,

  // Data Service (live scores, fixtures)
  DS_URL: __DEV__ ? DEV_DS_URL : PRODUCTION_DS_URL,

  WS_URL: __DEV__ ? DEV_DS_URL : PRODUCTION_DS_URL,

  TIMEOUT: 30000, // 30 seconds

  ENDPOINTS: {
    AUTH: {
      LOGIN: '/api/auth/login',
      REGISTER: '/api/auth/register',
      VERIFY_EMAIL: '/api/auth/verify-email',
      RESEND_CODE: '/api/auth/resend-code',
      REFRESH: '/api/auth/refresh',
      LOGOUT: '/api/auth/logout',
      LOGOUT_ALL: '/api/auth/logout-all',
      ME: '/api/auth/me',
      UPDATE_ME: '/api/auth/me',
    },
    SPORTS: '/api/sports',
    COMPETITIONS: '/api/competitions',
    COMPETITORS: '/api/competitors',
    EVENTS: '/api/events',
    LIVE_EVENTS: '/api/live',
    PREDICTIONS: '/api/predictions',
    LEAGUES: '/api/leagues',
    LEADERBOARD: '/api/leaderboard',
    USERS: '/api/users',
    BADGES: '/api/badges',
    INSIGHTS: '/api/insights',
    ADMIN: {
      STATS: '/api/admin/stats',
      COMPETITIONS: '/api/admin/competitions',
      COMPETITIONS_SEARCH: '/api/admin/competitions/search',
      USERS: '/api/admin/users',
    },
    PRESENCE: {
      WAKE: '/api/presence/wake',
      SLEEP: '/api/presence/sleep',
    },
  },
};
