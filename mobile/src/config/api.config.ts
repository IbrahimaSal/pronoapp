// API Configuration
export const API_CONFIG = {
  // Update this with your actual API URL
  BASE_URL: __DEV__
    ? 'http://localhost:3000' // Development - local API
    : 'https://api.pronoapp.com', // Production

  TIMEOUT: 30000, // 30 seconds

  ENDPOINTS: {
    AUTH: {
      LOGIN: '/auth/login',
      REGISTER: '/auth/register',
      REFRESH: '/auth/refresh',
      LOGOUT: '/auth/logout',
      LOGOUT_ALL: '/auth/logout-all',
      ME: '/auth/me',
    },
  },
};
