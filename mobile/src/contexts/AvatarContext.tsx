import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AVATAR_LIST } from '../assets/avatars/avatarList';
import { authService } from '../services/auth.service';

export const AVATAR_ID_KEY = '@pronoapp:avatarId';

interface AvatarContextType {
  avatarId:       string | null;
  avatarSource:   number | null;
  updateAvatarId: (id: string | null) => Promise<void>;
  refreshAvatar:  () => Promise<void>;
  clearAvatar:    () => Promise<void>;
}

const AvatarContext = createContext<AvatarContextType>({
  avatarId:       null,
  avatarSource:   null,
  updateAvatarId: async () => {},
  refreshAvatar:  async () => {},
  clearAvatar:    async () => {},
});

export const AvatarProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [avatarId, setAvatarId] = useState<string | null>(null);

  // Charge depuis AsyncStorage puis depuis le serveur si vide
  const refreshAvatar = useCallback(async () => {
    const local = await AsyncStorage.getItem(AVATAR_ID_KEY);
    if (local) {
      setAvatarId(local);
      return;
    }
    try {
      const user = await authService.getCurrentUser();
      if (user.avatarUrl) {
        setAvatarId(user.avatarUrl);
        await AsyncStorage.setItem(AVATAR_ID_KEY, user.avatarUrl);
      }
    } catch {
      // non authentifié ou réseau — silencieux
    }
  }, []);

  useEffect(() => { refreshAvatar(); }, []);

  const avatarSource = avatarId
    ? (AVATAR_LIST.find(a => a.id === avatarId)?.source ?? null)
    : null;

  // Sélection d'un avatar : persist local + serveur
  const updateAvatarId = useCallback(async (id: string | null) => {
    setAvatarId(id);
    if (id) {
      await AsyncStorage.setItem(AVATAR_ID_KEY, id);
      authService.updateAvatar(id).catch(() => {});
    } else {
      await AsyncStorage.removeItem(AVATAR_ID_KEY);
    }
  }, []);

  // Logout : vide l'état local sans toucher le serveur
  const clearAvatar = useCallback(async () => {
    setAvatarId(null);
    await AsyncStorage.removeItem(AVATAR_ID_KEY);
  }, []);

  return (
    <AvatarContext.Provider value={{ avatarId, avatarSource, updateAvatarId, refreshAvatar, clearAvatar }}>
      {children}
    </AvatarContext.Provider>
  );
};

export const useAvatar = () => useContext(AvatarContext);
