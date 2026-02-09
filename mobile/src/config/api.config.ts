import { Platform } from 'react-native';
import Config from 'react-native-config';

// API Configuration
export const API_CONFIG = {
  BASE_URL: Config.API_URL
    || (__DEV__
      ? Platform.OS === 'android'
        ? 'http://10.0.2.2:3000'
        : 'http://localhost:3000'
      : 'http://localhost:3000'),

  TIMEOUT: 30000, // 30 seconds

  ENDPOINTS: {
    AUTH: {
      LOGIN: '/api/auth/login',
      REGISTER: '/api/auth/register',
      REFRESH: '/api/auth/refresh',
      LOGOUT: '/api/auth/logout',
      LOGOUT_ALL: '/api/auth/logout-all',
      ME: '/api/auth/me',
    },
  },
};
