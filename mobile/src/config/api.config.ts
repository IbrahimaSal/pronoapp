import { Platform } from 'react-native';

// API Configuration
export const API_CONFIG = {
  // Update this with your actual API URL
  BASE_URL: __DEV__
    ? Platform.OS === 'android'
      ? 'http://10.0.2.2:3000' // Android emulator -> host machine
      : 'http://localhost:3000' // iOS simulator
    : 'https://api.pronoapp.com', // Production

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
