import Constants from 'expo-constants';

/**
 * Dynamic API URL that automatically picks up the host IP during development.
 * In production, it falls back to the production API URL.
 */
export const API_URL = __DEV__
  ? `http://${Constants.expoConfig?.hostUri?.split(':')[0]}:3000`
  : 'https://your-production-api.com';
