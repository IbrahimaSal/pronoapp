import AsyncStorage from '@react-native-async-storage/async-storage';

const ACCESS_TOKEN_KEY = '@pronoapp:accessToken';
const REFRESH_TOKEN_KEY = '@pronoapp:refreshToken';
const USER_KEY = '@pronoapp:user';
const EXPIRES_AT_KEY = '@pronoapp:expiresAt';

export const tokenStorage = {
  async setAccessToken(token: string): Promise<void> {
    await AsyncStorage.setItem(ACCESS_TOKEN_KEY, token);
  },

  async getAccessToken(): Promise<string | null> {
    return await AsyncStorage.getItem(ACCESS_TOKEN_KEY);
  },

  async setRefreshToken(token: string): Promise<void> {
    await AsyncStorage.setItem(REFRESH_TOKEN_KEY, token);
  },

  async getRefreshToken(): Promise<string | null> {
    return await AsyncStorage.getItem(REFRESH_TOKEN_KEY);
  },

  async setUser(user: any): Promise<void> {
    await AsyncStorage.setItem(USER_KEY, JSON.stringify(user));
  },

  async getUser(): Promise<any | null> {
    const user = await AsyncStorage.getItem(USER_KEY);
    return user ? JSON.parse(user) : null;
  },

  async clearTokens(): Promise<void> {
    await AsyncStorage.multiRemove([
      ACCESS_TOKEN_KEY,
      REFRESH_TOKEN_KEY,
      USER_KEY,
      EXPIRES_AT_KEY,
    ]);
  },

  async setTokens(accessToken: string, refreshToken: string, user?: any, expiresIn?: number): Promise<void> {
    const items: [string, string][] = [
      [ACCESS_TOKEN_KEY, accessToken],
      [REFRESH_TOKEN_KEY, refreshToken],
    ];

    if (user) {
      items.push([USER_KEY, JSON.stringify(user)]);
    }

    if (expiresIn) {
      // Calculer le timestamp d'expiration (maintenant + expiresIn en secondes)
      const expiresAt = Date.now() + expiresIn * 1000;
      items.push([EXPIRES_AT_KEY, expiresAt.toString()]);
    }

    await AsyncStorage.multiSet(items);
  },

  async getTokens(): Promise<{ accessToken: string; refreshToken: string } | null> {
    const [accessToken, refreshToken] = await AsyncStorage.multiGet([
      ACCESS_TOKEN_KEY,
      REFRESH_TOKEN_KEY,
    ]);

    const access = accessToken[1];
    const refresh = refreshToken[1];

    if (!access || !refresh) {
      return null;
    }

    return {
      accessToken: access,
      refreshToken: refresh,
    };
  },

  async getExpiresAt(): Promise<number | null> {
    const expiresAt = await AsyncStorage.getItem(EXPIRES_AT_KEY);
    return expiresAt ? parseInt(expiresAt, 10) : null;
  },
};
